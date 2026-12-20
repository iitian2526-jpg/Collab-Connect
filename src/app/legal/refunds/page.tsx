import { CrimsonCard, SilverBadge } from "@/components/ui/Primitives";

export default function RefundsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <SilverBadge className="mb-2">Legal</SilverBadge>
        <h1 className="cc-silver-text text-3xl font-bold">
          Refund &amp; Cancellation Policy
        </h1>
      </div>
      <CrimsonCard interactive={false} className="space-y-4 text-xs leading-relaxed text-[#D4D4D8]">
        <p>
          <strong className="text-white">1. Subscription Cancellations:</strong>{" "}
          Monthly and yearly Creator Pro / Brand Growth plans can be cancelled
          anytime. Access remains active until the end of the current billing period.
        </p>
        <p>
          <strong className="text-white">2. Collaboration Escrow Refunds:</strong> If
          a funded collaboration is mutually cancelled before deliverable submission or
          disputed prior to Brand approval, the escrowed amount is eligible for refund
          to the Brand&apos;s original payment method within 5–7 business days.
        </p>
        <p>
          <strong className="text-white">3. Released Payouts:</strong> Once a Brand
          explicitly approves deliverables and releases payout to the Creator, the
          transaction is final.
        </p>
      </CrimsonCard>
    </div>
  );
}
