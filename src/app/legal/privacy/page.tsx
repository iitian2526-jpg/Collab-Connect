import { CrimsonCard, SilverBadge } from "@/components/ui/Primitives";

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <SilverBadge className="mb-2">Legal</SilverBadge>
        <h1 className="cc-silver-text text-3xl font-bold">Privacy Policy</h1>
      </div>
      <CrimsonCard interactive={false} className="space-y-4 text-xs leading-relaxed text-[#D4D4D8]">
        <p>
          CollabConnect collects only the information necessary to operate creator-brand
          discovery, campaign collaboration, account security, and payment processing.
        </p>
        <p>
          <strong className="text-white">1. Private Data Protection:</strong> Private
          messages, passwords, OTPs, and payment credentials are never exposed in
          public directories or used to train external AI models.
        </p>
        <p>
          <strong className="text-white">2. Payments:</strong> Card, UPI, and bank
          checkout flows are processed by PCI-DSS compliant payment partners (such as
          Razorpay). CollabConnect stores only non-sensitive transaction references,
          UPI IDs, and masked last-4 account digits for creator payouts.
        </p>
        <p>
          <strong className="text-white">3. AI Personalization Control:</strong> Users
          may opt out of optional AI personalization anytime from their dashboard.
        </p>
      </CrimsonCard>
    </div>
  );
}
