import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isDemoModeEnabled } from "@/lib/auth/session";
import { getStore, nextId } from "@/lib/data/store";
import {
  calculateEscrowSplit,
  createRazorpayOrder,
  isRazorpayConfigured,
  verifyRazorpayPaymentSignature,
} from "@/lib/payments/razorpay";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const CreateEscrowSchema = z.object({
  collaborationId: z.string().min(1).max(64),
  grossAmountInr: z.number().int().min(100).max(5_000_000),
});

const EscrowActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("confirm_funding"),
    escrowId: z.string().min(1).max(64),
    razorpayOrderId: z.string().min(1).max(100),
    razorpayPaymentId: z.string().min(1).max(100),
    razorpaySignature: z.string().min(1).max(200),
  }),
  z.object({
    action: z.literal("release_payout"),
    escrowId: z.string().min(1).max(64),
    brandApproved: z.literal(true),
  }),
]);

export async function GET(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const collaborationId = searchParams.get("collaborationId");
    const store = getStore();

    const items = store.escrowPayments.filter((e) => {
      const isParticipant =
        e.brandId === auth.user.id ||
        e.creatorId === auth.user.id ||
        auth.user.role === "admin";
      if (!isParticipant) return false;
      return collaborationId ? e.collaborationId === collaborationId : true;
    });

    return NextResponse.json({ escrowPayments: items });
  });
}

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["brand", "admin"]);
    if (!auth.ok) return auth.response;

    if (!isRazorpayConfigured() && !isDemoModeEnabled()) {
      return NextResponse.json(
        { error: "Live payment gateway is not configured for this environment." },
        { status: 503 }
      );
    }

    const raw = await req.json().catch(() => null);
    const parsed = CreateEscrowSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid escrow amount (min ₹100) or collaborationId." },
        { status: 400 }
      );
    }

    const store = getStore();
    const collab = store.collaborations.find(
      (c) => c.id === parsed.data.collaborationId
    );
    if (
      !collab ||
      (collab.brandId !== auth.user.id && auth.user.role !== "admin")
    ) {
      return NextResponse.json(
        { error: "Only the collaboration brand can fund escrow." },
        { status: 403 }
      );
    }

    // Prevent duplicate active escrow on the same collaboration
    const hasActiveEscrow = store.escrowPayments.some(
      (e) =>
        e.collaborationId === collab.id &&
        (e.status === "escrow_funded" || e.status === "released")
    );
    if (hasActiveEscrow) {
      return NextResponse.json(
        { error: "This collaboration already has an active or released escrow." },
        { status: 409 }
      );
    }

    const split = calculateEscrowSplit(parsed.data.grossAmountInr);
    const order = await createRazorpayOrder({
      amountInr: split.grossAmountInr,
      receipt: `esc_${collab.id.slice(0, 12)}_${Date.now().toString(36)}`,
      notes: {
        collaborationId: collab.id,
        brandId: collab.brandId,
        creatorId: collab.creatorId,
      },
    });

    const escrow = {
      id: nextId("esc"),
      collaborationId: collab.id,
      brandId: collab.brandId,
      creatorId: collab.creatorId,
      grossAmountInr: split.grossAmountInr,
      platformFeePercent: split.platformFeePercent,
      platformFeeInr: split.platformFeeInr,
      creatorPayoutInr: split.creatorPayoutInr,
      provider: order.provider,
      providerOrderId: order.orderId,
      providerPaymentId: "",
      status: "created" as const,
      approvedByBrandAt: null,
      createdAt: new Date().toISOString(),
    };
    store.escrowPayments.unshift(escrow);

    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin.from("escrow_payments").insert({
        collaboration_id: collab.id,
        brand_id: collab.brandId,
        creator_id: collab.creatorId,
        gross_amount_inr: split.grossAmountInr,
        platform_fee_percent: split.platformFeePercent,
        platform_fee_inr: split.platformFeeInr,
        creator_payout_inr: split.creatorPayoutInr,
        provider: order.provider,
        provider_order_id: order.orderId,
        status: "created",
      });
    }

    return NextResponse.json(
      {
        escrow,
        keyId: order.keyId,
        sandboxMode: order.provider === "sandbox",
      },
      { status: 201 }
    );
  });
}

export async function PATCH(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["brand", "admin"]);
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = EscrowActionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid escrow action payload." },
        { status: 400 }
      );
    }

    const store = getStore();
    const escrow = store.escrowPayments.find(
      (e) => e.id === parsed.data.escrowId
    );
    if (
      !escrow ||
      (escrow.brandId !== auth.user.id && auth.user.role !== "admin")
    ) {
      return NextResponse.json(
        { error: "Unauthorized escrow access." },
        { status: 403 }
      );
    }

    const admin = createSupabaseAdminClient();

    if (parsed.data.action === "confirm_funding") {
      // Strict state-machine check: prevents resetting 'released' escrow back to 'escrow_funded'
      if (escrow.status !== "created") {
        return NextResponse.json(
          { error: "Escrow funding has already been processed." },
          { status: 409 }
        );
      }

      if (escrow.providerOrderId !== parsed.data.razorpayOrderId) {
        return NextResponse.json(
          { error: "Order ID mismatch." },
          { status: 400 }
        );
      }

      if (escrow.provider === "razorpay") {
        const valid = verifyRazorpayPaymentSignature({
          orderId: parsed.data.razorpayOrderId,
          paymentId: parsed.data.razorpayPaymentId,
          signature: parsed.data.razorpaySignature,
        });
        if (!valid) {
          return NextResponse.json(
            { error: "Invalid Razorpay signature." },
            { status: 400 }
          );
        }
      } else if (!isDemoModeEnabled()) {
        return NextResponse.json(
          { error: "Live payment gateway required in production." },
          { status: 503 }
        );
      }

      escrow.status = "escrow_funded";
      escrow.providerPaymentId = parsed.data.razorpayPaymentId;

      if (admin) {
        await admin
          .from("escrow_payments")
          .update({
            status: "escrow_funded",
            provider_payment_id: parsed.data.razorpayPaymentId,
          })
          .eq("provider_order_id", escrow.providerOrderId);
      }

      store.notifications.unshift({
        id: nextId("notif"),
        userId: escrow.creatorId,
        type: "payment",
        title: "Collaboration Escrow Funded",
        body: `₹${escrow.grossAmountInr.toLocaleString("en-IN")} placed in escrow (Net payout ₹${escrow.creatorPayoutInr.toLocaleString("en-IN")} after ${escrow.platformFeePercent}% platform fee).`,
        href: "/messages",
        readAt: null,
        createdAt: new Date().toISOString(),
      });

      return NextResponse.json({ escrow });
    }

    // Human-only release_payout
    if (escrow.status !== "escrow_funded") {
      return NextResponse.json(
        { error: "Escrow must be funded before payout can be released." },
        { status: 400 }
      );
    }

    const approvedAt = new Date().toISOString();
    escrow.status = "released";
    escrow.approvedByBrandAt = approvedAt;

    const collab = store.collaborations.find(
      (c) => c.id === escrow.collaborationId
    );
    if (collab) {
      collab.status = "completed";
    }

    if (admin) {
      await admin
        .from("escrow_payments")
        .update({
          status: "released",
          approved_by_brand_at: approvedAt,
        })
        .eq("provider_order_id", escrow.providerOrderId);

      await admin
        .from("collaborations")
        .update({ status: "completed" })
        .eq("id", escrow.collaborationId);
    }

    store.notifications.unshift({
      id: nextId("notif"),
      userId: escrow.creatorId,
      type: "payout",
      title: "Payout Released by Brand",
      body: `₹${escrow.creatorPayoutInr.toLocaleString("en-IN")} released for ${collab?.campaignTitle ?? "your collaboration"}.`,
      href: "/messages",
      readAt: null,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ escrow });
  });
}
