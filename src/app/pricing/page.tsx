"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { FilterTabs } from "@/components/motion/FilterTabs";
import { StaggerItem, StaggerSection } from "@/components/motion/MotionSections";
import {
  CrimsonCard,
  PrimaryButton,
  SecondaryButton,
  SilverBadge,
} from "@/components/ui/Primitives";
import type { PricingPlanConfig } from "@/lib/payments/razorpay";
import type { BillingCycle, PlanCode } from "@/types/collabconnect";

const BILLING_TABS = [
  { value: "monthly", label: "Monthly (Launch Offer)" },
  { value: "yearly", label: "Yearly (Save More)" },
];

export default function PricingPage() {
  const [plans, setPlans] = useState<PricingPlanConfig[]>([]);
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [feePercent, setFeePercent] = useState(8);
  const [currentTier, setCurrentTier] = useState<"free" | "premium">("free");
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);

  const [calcDealInr, setCalcDealInr] = useState(5000);
  const [busyPlan, setBusyPlan] = useState<PlanCode | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function loadPlans() {
    const res = await fetch("/api/payments/plans");
    const data = await res.json();
    setPlans(data.plans ?? []);
    setFeePercent(data.platformFeePercent ?? 8);
    setCurrentTier(data.currentPlanTier ?? "free");
    setRazorpayConfigured(Boolean(data.razorpayConfigured));
  }

  useEffect(() => {
    loadPlans();
  }, []);

  async function handleUpgrade(planCode: PlanCode) {
    if (planCode === "free" || busyPlan) return;
    setBusyPlan(planCode);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const orderRes = await fetch("/api/payments/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planCode, billingCycle: cycle }),
      });
      const orderData = await orderRes.json().catch(() => ({}));
      if (!orderRes.ok) {
        setErrorMsg(orderData.error ?? "Please sign in to upgrade your plan.");
        return;
      }

      if (orderData.sandboxMode) {
        // Test/Sandbox mode confirmation when live Razorpay keys are not yet configured
        const confirmRes = await fetch("/api/payments/subscribe", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            subscriptionId: orderData.subscription.id,
            razorpayOrderId: orderData.orderId,
            razorpayPaymentId: `pay_sandbox_${Date.now().toString(36)}`,
            razorpaySignature: "sandbox_verified",
          }),
        });
        const confirmData = await confirmRes.json().catch(() => ({}));
        if (!confirmRes.ok) {
          setErrorMsg(confirmData.error ?? "Could not activate subscription.");
          return;
        }
        setCurrentTier("premium");
        setStatusMsg(
          `Test-Sandbox activated ${planCode.replace("_", " ")}! Your daily AI limit is now 150 requests/day.`
        );
        return;
      }

      setStatusMsg(
        `Razorpay Order ${orderData.orderId} created for ₹${orderData.amountInr}. Complete payment in Razorpay Checkout.`
      );
    } finally {
      setBusyPlan(null);
    }
  }

  const calcFee = Math.round((calcDealInr * feePercent) / 100);
  const calcPayout = Math.max(0, calcDealInr - calcFee);

  return (
    <div className="space-y-10">
      <div className="flex flex-col items-center text-center">
        <SilverBadge className="mb-3">
          CollabConnect Plans &amp; Escrow • INR (₹)
        </SilverBadge>
        <h1 className="cc-silver-text text-4xl font-extrabold tracking-tight">
          Transparent Pricing for Creators &amp; Brands
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-[#A1A1AA]">
          Start free with 20 AI requests/day, upgrade with launch-offer plans for
          150 AI requests/day, and protect every Brand ↔ Creator deal with
          human-approved escrow.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <FilterTabs
            options={BILLING_TABS}
            value={cycle}
            layoutId="pricing-cycle-pill"
            onChange={(v) => setCycle(v as BillingCycle)}
          />
          <SilverBadge>
            Active Tier:{" "}
            <strong className="text-white uppercase">{currentTier}</strong>
          </SilverBadge>
          <SilverBadge>
            Gateway: {razorpayConfigured ? "Razorpay Live" : "Test Sandbox Mode"}
          </SilverBadge>
        </div>
      </div>

      {statusMsg && (
        <CrimsonCard interactive={false} className="border-[#EF4444]/60 p-4 text-center text-xs text-white">
          {statusMsg}
        </CrimsonCard>
      )}
      {errorMsg && (
        <CrimsonCard interactive={false} className="border-[#EF4444] bg-[#190A0E] p-4 text-center text-xs text-[#EF4444]">
          {errorMsg}
        </CrimsonCard>
      )}

      {/* Plans Grid */}
      <StaggerSection className="grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => {
          const price =
            cycle === "yearly" ? plan.yearlyPriceInr : plan.monthlyPriceInr;
          const isPro = plan.code !== "free";
          return (
            <StaggerItem key={plan.code}>
              <CrimsonCard
                className={`flex h-full flex-col justify-between p-6 ${
                  plan.code === "brand_growth"
                    ? "border-[#EF4444]/60 shadow-[0_0_28px_rgba(220,38,38,0.28)]"
                    : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-bold text-white">{plan.name}</h2>
                    <SilverBadge
                      className={
                        plan.launchOfferActive
                          ? "border-[#EF4444]/60 bg-[#991B1B]/35 text-white"
                          : ""
                      }
                    >
                      {plan.badge}
                    </SilverBadge>
                  </div>

                  <div className="mt-4 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-white">
                      ₹{price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs text-[#A1A1AA]">
                      / {cycle === "yearly" ? "year" : "month"}
                    </span>
                    {cycle === "monthly" &&
                      plan.launchOfferActive &&
                      plan.regularMonthlyPriceInr > plan.monthlyPriceInr && (
                        <span className="ml-1 text-xs text-[#A1A1AA] line-through">
                          ₹{plan.regularMonthlyPriceInr}
                        </span>
                      )}
                  </div>

                  <p className="mt-1 text-xs text-[#EF4444]">
                    {plan.aiDailyLimit} AI requests / day
                  </p>

                  <ul className="mt-5 space-y-2.5 text-xs text-[#D4D4D8]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 border-t border-white/10 pt-4">
                  {isPro ? (
                    <PrimaryButton
                      type="button"
                      disabled={busyPlan === plan.code}
                      onClick={() => handleUpgrade(plan.code)}
                      className="w-full"
                    >
                      <CreditCard className="h-4 w-4" />
                      {busyPlan === plan.code
                        ? "Processing..."
                        : `Choose ${plan.name}`}
                    </PrimaryButton>
                  ) : (
                    <SecondaryButton type="button" disabled className="w-full">
                      <Sparkles className="h-4 w-4 text-[#D4D4D8]" />
                      Included Free
                    </SecondaryButton>
                  )}
                </div>
              </CrimsonCard>
            </StaggerItem>
          );
        })}
      </StaggerSection>

      {/* Brand <-> Creator Escrow & Commission Calculator */}
      <CrimsonCard interactive={false} className="p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#EF4444]">
              <ShieldCheck className="h-4 w-4" />
              Brand ↔ Creator Escrow Protection
            </div>
            <h2 className="cc-silver-text text-2xl font-bold">
              {feePercent}% Platform Fee — Released Only After Brand Approval
            </h2>
            <p className="text-xs leading-relaxed text-[#A1A1AA]">
              When a brand accepts a creator&apos;s offer, the campaign amount is
              funded into escrow inside the collaboration workspace. Creators receive
              their payout via UPI or Bank transfer only after the brand explicitly
              approves deliverables (AI never triggers payments automatically).
            </p>
          </div>

          <div className="rounded-xl border border-white/15 bg-[#050505]/80 p-5">
            <label className="mb-2 flex items-center justify-between text-xs font-medium text-[#D4D4D8]">
              <span className="flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5 text-[#EF4444]" />
                Collaboration Deal Amount (₹ INR)
              </span>
              <span className="font-bold text-white">
                ₹{calcDealInr.toLocaleString("en-IN")}
              </span>
            </label>
            <input
              type="range"
              min={1000}
              max={50000}
              step={500}
              value={calcDealInr}
              onChange={(e) => setCalcDealInr(Number(e.target.value))}
              className="w-full accent-[#DC2626]"
            />
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg border border-white/10 bg-[#0F0F12] p-2.5">
                <p className="text-[#A1A1AA]">Brand Pays</p>
                <p className="mt-1 font-bold text-white">
                  ₹{calcDealInr.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#0F0F12] p-2.5">
                <p className="text-[#A1A1AA]">Fee ({feePercent}%)</p>
                <p className="mt-1 font-bold text-[#EF4444]">
                  -₹{calcFee.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-lg border border-[#EF4444]/40 bg-[#0F0F12] p-2.5">
                <p className="text-[#A1A1AA]">Creator Gets</p>
                <p className="mt-1 font-bold text-white">
                  ₹{calcPayout.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          </div>
        </div>
      </CrimsonCard>
    </div>
  );
}
