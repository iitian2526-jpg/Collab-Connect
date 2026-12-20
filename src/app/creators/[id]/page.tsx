import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin, MessageSquare } from "lucide-react";
import { getStore } from "@/lib/data/store";
import { ConnectButton } from "@/components/ui/ConnectButton";
import {
  AIGeneratedBadge,
  CrimsonCard,
  SilverBadge,
  VerifiedDataBadge,
} from "@/components/ui/Primitives";

export default async function CreatorProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const store = getStore();
  const creator = store.creators.find((c) => c.userId === id);

  if (!creator) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <Link
        href="/creators"
        className="inline-flex items-center gap-1.5 text-xs text-[#BFC3C7] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Creators
      </Link>

      <CrimsonCard className="p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="cc-silver-text text-3xl font-bold">{creator.fullName}</h1>
              {creator.engagementVerified ? (
                <VerifiedDataBadge label="Verified Metrics" />
              ) : (
                <SilverBadge>Self-Reported Metrics</SilverBadge>
              )}
              {creator.bioAiGenerated && <AIGeneratedBadge label="AI-Assisted Bio" />}
            </div>
            <p className="mt-1 text-sm font-medium text-[#BFC3C7]">{creator.headline}</p>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[#A5A5A5]">
              <MapPin className="h-3.5 w-3.5 text-[#E62429]" />
              {creator.location} • Audience: {creator.audienceLocation || "General"} • Speaks{" "}
              {creator.languages.join(", ")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ConnectButton
              idleLabel="Collaborate"
              connectedLabel="Connected ✓"
            />
            <Link
              href="/messages"
              className="cc-sheen-btn inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0A0A0C] px-4 py-2 text-xs font-semibold text-white hover:border-[#EF4444]/60"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#EF4444]" />
              Contact Creator
            </Link>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-white/90">{creator.bio}</p>

        <div className="mt-6 grid gap-4 border-t border-[#C8102E]/20 pt-5 sm:grid-cols-4">
          <div>
            <p className="text-xs text-[#A5A5A5]">Primary Platform</p>
            <p className="text-base font-bold text-white">{creator.primaryPlatform}</p>
          </div>
          <div>
            <p className="text-xs text-[#A5A5A5]">Followers</p>
            <p className="text-base font-bold text-white">
              {creator.followerCount.toLocaleString("en-IN")}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A5A5A5]">Engagement Rate</p>
            <p className="text-base font-bold text-white">
              {creator.engagementRate ? `${creator.engagementRate}%` : "N/A"}{" "}
              <span className="text-xs font-normal text-[#A5A5A5]">
                ({creator.engagementVerified ? "Verified" : "Self-reported"})
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#A5A5A5]">Starting Price</p>
            <p className="text-base font-bold text-[#E62429]">
              {creator.startingPrice
                ? `₹${creator.startingPrice.toLocaleString("en-IN")}`
                : "Not listed"}
            </p>
          </div>
        </div>
      </CrimsonCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <CrimsonCard>
          <h2 className="mb-3 text-lg font-semibold text-white">Services Offered</h2>
          <div className="space-y-3">
            {creator.services.map((srv) => (
              <div
                key={srv.name}
                className="rounded-lg border border-[#C8102E]/25 bg-[#111111] p-3.5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">{srv.name}</p>
                  <span className="text-xs font-bold text-[#E62429]">
                    ₹{srv.price.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#A5A5A5]">{srv.description}</p>
                <p className="mt-1 text-[11px] text-[#BFC3C7]">
                  Deliverable: {srv.deliverable}
                </p>
              </div>
            ))}
          </div>
        </CrimsonCard>

        <CrimsonCard>
          <h2 className="mb-3 text-lg font-semibold text-white">Portfolio &amp; Past Collabs</h2>
          <div className="space-y-3">
            {creator.portfolioItems.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-[#C8102E]/25 bg-[#111111] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  {item.verifiedCollab && <VerifiedDataBadge label="Verified Collab" />}
                </div>
                <p className="mt-1 text-xs text-[#A5A5A5]">{item.description}</p>
                <p className="mt-1 text-[11px] text-[#BFC3C7]">
                  {item.platform} • {item.category}
                  {item.metricsNote ? ` • ${item.metricsNote}` : ""}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {Object.entries(creator.socialLinks).map(([key, url]) => (
              <a
                key={key}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded border border-[#BFC3C7]/30 bg-[#111111] px-2.5 py-1 text-xs text-[#BFC3C7] hover:text-white"
              >
                {key}
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </CrimsonCard>
      </div>
    </div>
  );
}
