import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Bookmark, Compass, Sparkles, Users } from "lucide-react";
import { getUserOrNullForUI } from "@/lib/auth/session";
import { getStore } from "@/lib/data/store";
import { CrimsonCard, SilverBadge } from "@/components/ui/Primitives";
import { PrivacyOptOutToggle } from "@/components/ai/PrivacyOptOutToggle";

export default async function BrandDashboardPage() {
  const user = await getUserOrNullForUI();
  if (!user) redirect("/login");
  const store = getStore();
  const brand = store.brands.find((b) => b.userId === user.id) ?? store.brands[0];
  const myCampaigns = store.campaigns.filter((c) => c.brandId === brand.userId);
  const myShortlists = store.shortlists.filter((s) => s.brandId === brand.userId);
  const shortlistedCreators = myShortlists
    .map((s) => store.creators.find((c) => c.userId === s.creatorId))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <SilverBadge className="mb-2">Brand Workspace</SilverBadge>
          <h1 className="cc-silver-text text-3xl font-bold">{brand.companyName}</h1>
          <p className="mt-1 text-sm text-[#A5A5A5]">
            {brand.industry} • {brand.location}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/ai-finder"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E62429]/60 bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E62429]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Creator Finder
          </Link>
          <Link
            href="/campaigns?assistant=open"
            className="inline-flex items-center gap-2 rounded-lg border border-[#C8102E]/40 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:border-[#E62429]"
          >
            <Compass className="h-3.5 w-3.5 text-[#E62429]" />
            AI Campaign Assistant
          </Link>
        </div>
      </div>

      {/* Brand AI Quick Actions (Section 13.G) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Find creators", href: "/ai-finder", icon: Sparkles },
          { label: "Improve campaign briefs", href: "/campaigns?assistant=open", icon: Compass },
          { label: "Compare creator matches", href: "/creators", icon: Users },
          { label: "Understand recommendations", href: "/ai-finder", icon: Bookmark },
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
            <h2 className="text-lg font-semibold text-white">Your Campaigns</h2>
            <Link href="/campaigns" className="text-xs text-[#E62429] hover:underline">
              Manage all
            </Link>
          </div>
          <div className="space-y-3">
            {myCampaigns.map((camp) => (
              <Link
                key={camp.id}
                href={`/campaigns/${camp.id}`}
                className="block rounded-lg border border-[#C8102E]/25 bg-[#111111] p-4 transition hover:border-[#E62429]"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">{camp.title}</h3>
                  <SilverBadge>{camp.status}</SilverBadge>
                </div>
                <p className="mt-1 text-xs text-[#A5A5A5]">
                  Budget: ₹{camp.budgetMin.toLocaleString("en-IN")} – ₹
                  {camp.budgetMax.toLocaleString("en-IN")} • {camp.requiredPlatforms.join(", ")}
                </p>
              </Link>
            ))}
          </div>
        </CrimsonCard>

        <div className="space-y-6">
          <CrimsonCard>
            <h2 className="mb-3 text-base font-semibold text-white">
              Shortlisted Creators ({shortlistedCreators.length})
            </h2>
            <div className="space-y-2.5">
              {shortlistedCreators.length === 0 && (
                <p className="text-xs text-[#A5A5A5]">No shortlisted creators yet.</p>
              )}
              {shortlistedCreators.map((creator) => (
                <Link
                  key={creator.userId}
                  href={`/creators/${creator.userId}`}
                  className="flex items-center justify-between rounded-lg border border-[#C8102E]/20 bg-[#111111] px-3 py-2 text-xs hover:border-[#E62429]"
                >
                  <div>
                    <p className="font-semibold text-white">{creator.fullName}</p>
                    <p className="text-[#A5A5A5]">
                      {creator.location} • {creator.primaryPlatform}
                    </p>
                  </div>
                  <span className="font-semibold text-[#BFC3C7]">
                    ₹{creator.startingPrice?.toLocaleString("en-IN")}
                  </span>
                </Link>
              ))}
            </div>
          </CrimsonCard>

          <PrivacyOptOutToggle initialOptIn={user.aiPersonalizationOptIn} />
        </div>
      </div>
    </div>
  );
}
