import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isDemoModeEnabled } from "@/lib/auth/session";
import { getStore, nextId } from "@/lib/data/store";
import {
  createRazorpayOrder,
  getPlanAmountInr,
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from "@/lib/payments/razorpay";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const CreateSubscribeOrderSchema = z.object({
  planCode: z.enum(["creator_pro", "brand_growth"]),
  billingCycle: z.enum(["monthly", "yearly"]).default("monthly"),
});

const ConfirmSubscribeSchema = z.object({
  subscriptionId: z.string().min(1).max(64),
  razorpayOrderId: z.string().min(1).max(100),
  razorpayPaymentId: z.string().min(1).max(100),
  razorpaySignature: z.string().min(1).max(200),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    if (!isRazorpayConfigured() && !isDemoModeEnabled()) {
      return NextResponse.json(
        { error: "Live payment gateway is not configured for this environment." },
        { status: 503 }
      );
    }

    const raw = await req.json().catch(() => null);
    const parsed = CreateSubscribeOrderSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid subscription plan selection." },
        { status: 400 }
      );
    }

    if (
      (parsed.data.planCode === "creator_pro" && auth.user.role === "brand") ||
      (parsed.data.planCode === "brand_growth" && auth.user.role === "creator")
    ) {
      return NextResponse.json(
        { error: "Selected plan does not match your account role." },
        { status: 403 }
      );
    }

    const amountInr = getPlanAmountInr(
      parsed.data.planCode,
      parsed.data.billingCycle
    );
    const order = await createRazorpayOrder({
      amountInr,
      receipt: `sub_${auth.user.id.slice(0, 12)}_${Date.now().toString(36)}`,
      notes: {
        userId: auth.user.id,
        planCode: parsed.data.planCode,
        billingCycle: parsed.data.billingCycle,
      },
    });

    const store = getStore();
    const subscription = {
      id: nextId("sub"),
      userId: auth.user.id,
      planCode: parsed.data.planCode,
      billingCycle: parsed.data.billingCycle,
      amountInr,
      provider: order.provider,
      providerOrderId: order.orderId,
      providerPaymentId: "",
      status: "pending" as const,
      currentPeriodEnd: null,
      createdAt: new Date().toISOString(),
    };
    store.subscriptions.unshift(subscription);

    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin.from("subscriptions").insert({
        user_id: auth.user.id,
        plan_code: parsed.data.planCode,
        billing_cycle: parsed.data.billingCycle,
        amount_inr: amountInr,
        provider: order.provider,
        provider_order_id: order.orderId,
        status: "pending",
      });
    }

    return NextResponse.json(
      {
        subscription,
        orderId: order.orderId,
        amountInr,
        keyId: order.keyId,
        sandboxMode: order.provider === "sandbox",
      },
      { status: 201 }
    );
  });
}

export async function PATCH(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = ConfirmSubscribeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment confirmation payload." },
        { status: 400 }
      );
    }

    const store = getStore();
    const sub = store.subscriptions.find(
      (s) =>
        s.id === parsed.data.subscriptionId &&
        s.userId === auth.user.id &&
        s.providerOrderId === parsed.data.razorpayOrderId
    );
    if (!sub) {
      return NextResponse.json(
        { error: "Subscription order not found." },
        { status: 404 }
      );
    }

    // Prevent replay attacks extending subscription period repeatedly
    if (sub.status !== "pending") {
      return NextResponse.json(
        { error: "Subscription order has already been processed." },
        { status: 409 }
      );
    }

    if (sub.provider === "razorpay") {
      const valid = verifyRazorpayPaymentSignature({
        orderId: parsed.data.razorpayOrderId,
        paymentId: parsed.data.razorpayPaymentId,
        signature: parsed.data.razorpaySignature,
      });
      if (!valid) {
        return NextResponse.json(
          { error: "Invalid Razorpay payment signature." },
          { status: 400 }
        );
      }
    } else if (!isDemoModeEnabled()) {
      return NextResponse.json(
        { error: "Live payment gateway is required in production." },
        { status: 503 }
      );
    }

    const days = sub.billingCycle === "yearly" ? 365 : 30;
    sub.status = "active";
    sub.providerPaymentId = parsed.data.razorpayPaymentId;
    sub.currentPeriodEnd = new Date(
      Date.now() + days * 86_400_000
    ).toISOString();

    const user = store.users.find((u) => u.id === auth.user.id);
    if (user) {
      user.planTier = "premium";
    }

    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin
        .from("profiles")
        .update({ plan_tier: "premium" })
        .eq("id", auth.user.id);
      await admin
        .from("subscriptions")
        .update({
          status: "active",
          provider_payment_id: parsed.data.razorpayPaymentId,
          current_period_end: sub.currentPeriodEnd,
        })
        .eq("provider_order_id", sub.providerOrderId);
    }

    return NextResponse.json({
      activated: true,
      planTier: "premium",
      subscription: sub,
    });
  });
}
