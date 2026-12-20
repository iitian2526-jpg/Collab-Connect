import { CrimsonCard, SilverBadge } from "@/components/ui/Primitives";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <SilverBadge className="mb-2">Legal</SilverBadge>
        <h1 className="cc-silver-text text-3xl font-bold">
          Terms &amp; Conditions
        </h1>
      </div>
      <CrimsonCard interactive={false} className="space-y-4 text-xs leading-relaxed text-[#D4D4D8]">
        <p>
          By accessing CollabConnect, Brands, Editors, and Content Creators agree to
          provide accurate profile information and comply with applicable advertising
          disclosure standards (#Ad / #Collaboration).
        </p>
        <p>
          <strong className="text-white">1. Human Approval:</strong> AI tools provide
          drafts and explainable recommendations only. Users are solely responsible
          for reviewing and approving profiles, campaign briefs, proposals, and
          deliverable sign-offs.
        </p>
        <p>
          <strong className="text-white">2. Platform Fee &amp; Escrow:</strong>{" "}
          CollabConnect deducts the disclosed platform commission (5%–10%) on funded
          Brand ↔ Creator collaborations upon explicit Brand deliverable approval.
        </p>
        <p>
          <strong className="text-white">3. Subscriptions:</strong> Creator Pro and
          Brand Growth subscriptions renew per selected billing cycle and may be
          cancelled anytime prior to renewal.
        </p>
      </CrimsonCard>
    </div>
  );
}
