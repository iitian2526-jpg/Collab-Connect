import crypto from "node:crypto";
import { BillingCycle, PlanCode } from "@/types/collabconnect";

export interface PricingPlanConfig {
  code: PlanCode;
  name: string;
  targetRole: "all" | "creator" | "brand";
  badge: string;
  launchOfferActive: boolean;
  monthlyPriceInr: number;
  regularMonthlyPriceInr: number;
  yearlyPriceInr: number;
  aiDailyLimit: number;
  features: string[];
}

export const PRICING_PLANS: PricingPlanConfig[] = [
  {
    code: "free",
    name: "Free",
    targetRole: "all",
    badge: "Starter",
    launchOfferActive: false,
    monthlyPriceInr: 0,
    regularMonthlyPriceInr: 0,
    yearlyPriceInr: 0,
    aiDailyLimit: 20,
    features: [
      "Basic Creator / Brand profile",
      "20 AI requests / day",
      "Standard creator & campaign search",
      "Campaign applications & collaboration chat",
    ],
  },
  {
    code: "creator_pro",
    name: "Creator Pro",
    targetRole: "creator",
    badge: "Launch Offer",
    launchOfferActive: true,
    monthlyPriceInr: 199,
    regularMonthlyPriceInr: 399,
    yearlyPriceInr: 2999,
    aiDailyLimit: 150,
    features: [
      "150 AI requests / day",
      "Full AI Profile Builder & Bio Optimizer",
      "AI Personalized Proposal Assistant",
      "Priority discovery ranking & Verified Badge eligibility",
    ],
  },
  {
    code: "brand_growth",
    name: "Brand Growth",
    targetRole: "brand",
    badge: "Launch Offer",
    launchOfferActive: true,
    monthlyPriceInr: 799,
    regularMonthlyPriceInr: 1499,
    yearlyPriceInr: 9999,
    aiDailyLimit: 150,
    features: [
      "150 AI requests / day",
      "Unlimited AI Creator Finder & Side-by-Side Compare",
      "AI Campaign Brief Builder with real market pricing",
      "CSV Shortlist Export & Brand Escrow Protection",
    ],
  },
];

export function getPlatformCommissionPercent(): number {
  const raw = Number(process.env.PLATFORM_COMMISSION_PERCENT ?? "8");
  if (!Number.isFinite(raw)) return 8;
  return Math.min(10, Math.max(5, raw));
}

export function calculateEscrowSplit(
  grossAmountInr: number,
  feePercent = getPlatformCommissionPercent()
): {
  grossAmountInr: number;
  platformFeePercent: number;
  platformFeeInr: number;
  creatorPayoutInr: number;
} {
  const cleanGross = Math.max(0, Math.round(grossAmountInr));
  const platformFeeInr = Math.round((cleanGross * feePercent) / 100);
  const creatorPayoutInr = Math.max(0, cleanGross - platformFeeInr);
  return {
    grossAmountInr: cleanGross,
    platformFeePercent: feePercent,
    platformFeeInr,
    creatorPayoutInr,
  };
}

export function getPlanAmountInr(
  planCode: PlanCode,
  cycle: BillingCycle
): number {
  const plan = PRICING_PLANS.find((p) => p.code === planCode);
  if (!plan) return 0;
  return cycle === "yearly" ? plan.yearlyPriceInr : plan.monthlyPriceInr;
}

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  );
}

export async function createRazorpayOrder(params: {
  amountInr: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<{
  orderId: string;
  provider: "razorpay" | "sandbox";
  keyId: string | null;
}> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (keyId && keySecret && params.amountInr > 0) {
    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        amount: Math.round(params.amountInr * 100), // Razorpay expects paise
        currency: "INR",
        receipt: params.receipt.slice(0, 40),
        notes: params.notes,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      return {
        orderId: String(data.id),
        provider: "razorpay",
        keyId,
      };
    }
    throw new Error(`Razorpay order creation failed (HTTP ${res.status})`);
  }

  return {
    orderId: `order_sandbox_${Date.now().toString(36)}`,
    provider: "sandbox",
    keyId: null,
  };
}

export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");
  const a = Buffer.from(params.signature, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  providedSignature: string
): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret || !providedSignature) return false;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");
  const a = Buffer.from(providedSignature, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
