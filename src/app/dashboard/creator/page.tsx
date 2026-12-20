import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCircle2, Circle, Compass, FileText, Sparkles, UserCheck } from "lucide-react";
import { getUserOrNullForUI } from "@/lib/auth/session";
import { getStore } from "@/lib/data/store";
import { analyzeProfileGaps } from "@/lib/ai/services/profile-assistant";
import { CrimsonCard, SilverBadge, VerifiedDataBadge } from "@/components/ui/Primitives";
import { PrivacyOptOutToggle } from "@/components/ai/PrivacyOptOutToggle";

export default async function CreatorDashboardPage() {
  const user = await getUserOrNullForUI();
  if (!user) redirect("/login");
  const store = getStore();
  const creator =
    store.creators.find((c) => c.userId === user.id) ?? store.creators[0];
  const checklist = analyzeProfileGaps(creator);
  const completedCount = checklist.filter((i) => i.completed).length;

  const myApplications = store.applications.filter(
    (a) => a.creatorId === creator.userId
  );
  const openCampaigns = store.campaigns.filter((c) => c.status === "published");

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <SilverBadge className="mb-2">Creator Workspace</SilverBadge>
          <h1 className="cc-silver-text text-3xl font-bold">{creator.fullName}</h1>
          <p className="mt-1 text-sm text-[#A5A5A5]">{creator.headline}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/ai-profile"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E62429]/60 bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E62429]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Profile Builder
          </Link>
          <Link
            href="/campaigns"
            className="inline-flex items-center gap-2 rounded-lg border border-[#C8102E]/40 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:border-[#E62429]"
          >
            <Compass className="h-3.5 w-3.5 text-[#E62429]" />
            Find Suitable Campaigns
          </Link>
        </div>
      </div>

      {/* Creator AI Quick Actions (Section 13.G) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Build my profile", href: "/ai-profile", icon: UserCheck },
          { label: "Improve my bio", href: "/ai-profile?tab=improve", icon: Sparkles },
          { label: "Find suitable campaigns", href: "/campaigns", icon: Compass },
          { label: "Write my proposal", href: "/campaigns/camp-1", icon: FileText },
          { label: "Improve my portfolio", href: "/ai-profile?tab=portfolio", icon: Sparkles },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <Link key={action.label} href={action.href}>
              <CrimsonCard className="flex h-full items-center justify-between p-4">
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 text-[#E62429]" />
                  <span className="text-xs font-semibold text-white">{action.label}</span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#BFC3C7]" />
              </CrimsonCard>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <CrimsonCard className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              Profile Completion &amp; Improvement Checklist
            </h2>
            <span className="text-xs font-semibold text-[#BFC3C7]">
              {completedCount}/{checklist.length} Complete
            </span>
          </div>
          <div className="space-y-2.5">
            {checklist.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-[#C8102E]/20 bg-[#111111] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  {item.completed ? (
                    <CheckCircle2 className="h-4 w-4 text-[#BFC3C7]" />
                  ) : (
                    <Circle className="h-4 w-4 text-[#E62429]" />
                  )}
                  <span className="text-xs text-white">{item.label}</span>
                </div>
                <span className="rounded bg-[#171717] px-2 py-0.5 text-[10px] uppercase text-[#A5A5A5]">
                  {item.priority}
                </span>
              </div>
            ))}
          </div>
        </CrimsonCard>

        <div className="space-y-6">
          <CrimsonCard>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Verified Snapshot</h2>
              {creator.engagementVerified && <VerifiedDataBadge />}
            </div>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#A5A5A5]">Primary Platform</dt>
                <dd className="font-semibold text-white">{creator.primaryPlatform}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#A5A5A5]">Starting Rate</dt>
                <dd className="font-semibold text-white">
                  {creator.startingPrice
                    ? `₹${creator.startingPrice.toLocaleString("en-IN")}`
                    : "Not set"}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#A5A5A5]">Applications Submitted</dt>
                <dd className="font-semibold text-white">{myApplications.length}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#A5A5A5]">Matching Campaigns</dt>
                <dd className="font-semibold text-white">{openCampaigns.length}</dd>
              </div>
            </dl>
          </CrimsonCard>

          <PrivacyOptOutToggle initialOptIn={user.aiPersonalizationOptIn} />
        </div>
      </div>
    </div>
  );
}
