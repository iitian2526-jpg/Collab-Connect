import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/data/store";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import { withApiErrorBoundary } from "@/lib/security/api-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
      };
    };
  };
}

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") ?? "";

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return NextResponse.json(
        { error: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    let event: RazorpayWebhookPayload;
    try {
      event = JSON.parse(rawBody) as RazorpayWebhookPayload;
    } catch {
      return NextResponse.json(
        { error: "Malformed JSON webhook body." },
        { status: 400 }
      );
    }

    const paymentEntity = event.payload?.payment?.entity;
    const orderId = paymentEntity?.order_id;
    const paymentId = paymentEntity?.id ?? "";
    const paidPaise = Number(paymentEntity?.amount ?? 0);
    const currency = String(paymentEntity?.currency ?? "").toUpperCase();

    if (!orderId) {
      return NextResponse.json({ received: true });
    }

    const store = getStore();
    const admin = createSupabaseAdminClient();

    if (event.event === "payment.captured") {
      if (currency !== "INR") {
        return NextResponse.json(
          { error: "Unexpected payment currency." },
          { status: 400 }
        );
      }

      const sub = store.subscriptions.find((s) => s.providerOrderId === orderId);
      if (sub && sub.status === "pending") {
        if (paidPaise < sub.amountInr * 100) {
          return NextResponse.json(
            { error: "Captured amount is less than subscription amount." },
            { status: 400 }
          );
        }
        const days = sub.billingCycle === "yearly" ? 365 : 30;
        sub.status = "active";
        sub.providerPaymentId = paymentId;
        sub.currentPeriodEnd = new Date(
          Date.now() + days * 86_400_000
        ).toISOString();
        const user = store.users.find((u) => u.id === sub.userId);
        if (user) user.planTier = "premium";

        if (admin) {
          await admin
            .from("profiles")
            .update({ plan_tier: "premium" })
            .eq("id", sub.userId);
          await admin
            .from("subscriptions")
            .update({
              status: "active",
              provider_payment_id: paymentId,
              current_period_end: sub.currentPeriodEnd,
            })
            .eq("provider_order_id", orderId);
        }
      }

      const escrow = store.escrowPayments.find(
        (e) => e.providerOrderId === orderId
      );
      if (escrow && escrow.status === "created") {
        if (paidPaise < escrow.grossAmountInr * 100) {
          return NextResponse.json(
            { error: "Captured amount is less than escrow amount." },
            { status: 400 }
          );
        }
        escrow.status = "escrow_funded";
        escrow.providerPaymentId = paymentId;

        if (admin) {
          await admin
            .from("escrow_payments")
            .update({
              status: "escrow_funded",
              provider_payment_id: paymentId,
            })
            .eq("provider_order_id", orderId);
        }
      }
    }

    if (event.event === "payment.failed") {
      const escrow = store.escrowPayments.find(
        (e) => e.providerOrderId === orderId
      );
      if (escrow && escrow.status === "created") {
        escrow.status = "failed";
        if (admin) {
          await admin
            .from("escrow_payments")
            .update({ status: "failed" })
            .eq("provider_order_id", orderId);
        }
      }
    }

    return NextResponse.json({ received: true });
  });
}
