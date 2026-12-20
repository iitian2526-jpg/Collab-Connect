import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getStore } from "@/lib/data/store";
import {
  getPlatformCommissionPercent,
  isRazorpayConfigured,
  PRICING_PLANS,
} from "@/lib/payments/razorpay";
import { withApiErrorBoundary } from "@/lib/security/api-guard";

export async function GET() {
  return withApiErrorBoundary(async () => {
    const user = await getCurrentUser();
    const store = getStore();
    const activeSubscription = user
      ? store.subscriptions.find(
          (s) => s.userId === user.id && s.status === "active"
        ) ?? null
      : null;

    return NextResponse.json({
      plans: PRICING_PLANS,
      platformFeePercent: getPlatformCommissionPercent(),
      razorpayConfigured: isRazorpayConfigured(),
      currentPlanTier: user?.planTier ?? "free",
      activeSubscription,
    });
  });
}
