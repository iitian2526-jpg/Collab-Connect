import { Mail, MapPin, ShieldCheck } from "lucide-react";
import { CrimsonCard, SilverBadge } from "@/components/ui/Primitives";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <SilverBadge className="mb-2">Support</SilverBadge>
        <h1 className="cc-silver-text text-3xl font-bold">
          Contact CollabConnect
        </h1>
      </div>
      <CrimsonCard interactive={false} className="space-y-4 text-sm text-[#D4D4D8]">
        <p className="text-xs text-[#A1A1AA]">
          For billing, escrow disputes, account recovery, or compliance inquiries,
          reach our support team:
        </p>
        <div className="space-y-3 text-xs">
          <p className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#EF4444]" />
            <span>support@collabconnect.in</span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#EF4444]" />
            <span>Pune, Maharashtra, India</span>
          </p>
          <p className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#D4D4D8]" />
            <span>Response SLA: Within 24–48 business hours</span>
          </p>
        </div>
      </CrimsonCard>
    </div>
  );
}
