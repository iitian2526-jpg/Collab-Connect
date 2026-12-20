"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, PlusCircle, Sparkles } from "lucide-react";
import { FilterTabs } from "@/components/motion/FilterTabs";
import { StaggerItem, StaggerSection } from "@/components/motion/MotionSections";
import { CrimsonSkeletonGrid } from "@/components/ui/CrimsonSkeleton";
import {
  AIGeneratedBadge,
  CrimsonCard,
  PrimaryButton,
  SecondaryButton,
  SilverBadge,
} from "@/components/ui/Primitives";
import type { CampaignGenerationOutput } from "@/lib/ai/schemas";
import type { CampaignRecord } from "@/types/collabconnect";

const CAMPAIGN_TABS = [
  { value: "", label: "All Campaigns" },
  { value: "Instagram", label: "Instagram" },
  { value: "YouTube", label: "YouTube" },
];

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [platformFilter, setPlatformFilter] = useState("");
  const [idea, setIdea] = useState(
    "Launch our budget wireless earbuds in Maharashtra with Instagram tech creators speaking Hindi or Marathi."
  );
  const [draft, setDraft] = useState<CampaignGenerationOutput | null>(null);
  const [brandApproved, setBrandApproved] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function loadCampaigns() {
    setLoadingList(true);
    try {
      const res = await fetch("/api/campaigns");
      const data = await res.json();
      setCampaigns(data.campaigns ?? []);
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    loadCampaigns();
  }, []);

  async function generateCampaign(e: React.FormEvent) {
    e.preventDefault();
    setLoadingAI(true);
    setMessage(null);
    setBrandApproved(false);
    try {
      const res = await fetch("/api/ai/campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error ?? "Could not generate campaign brief.");
        return;
      }
      setDraft(data.draft);
    } finally {
      setLoadingAI(false);
    }
  }

  async function publishDraft() {
    if (!draft) return;
    setMessage(null);
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: draft.title,
        description: draft.description,
        brief: draft.brief,
        category: draft.category,
        requiredPlatforms: draft.requiredPlatforms,
        deliverables: draft.deliverables,
        contentRequirements: draft.contentRequirements,
        budgetMin: draft.budgetGuidance.min,
        budgetMax: draft.budgetGuidance.max,
        timeline: draft.timeline,
        selectionCriteria: draft.selectionCriteria,
        targetLocation: draft.targetLocation,
        preferredLanguages: draft.preferredLanguages,
        objective: draft.objective,
        status: "published",
        aiAssisted: true,
        brandApproved,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error ?? "Approval required before publishing.");
      return;
    }
    setDraft(null);
    setMessage("Campaign published after your approval!");
    await loadCampaigns();
  }

  return (
    <div className="space-y-8">
      <div>
        <SilverBadge className="mb-2">Campaign Marketplace</SilverBadge>
        <h1 className="cc-silver-text text-3xl font-bold">
          Brand Campaigns &amp; AI Campaign Assistant
        </h1>
        <p className="mt-1 text-sm text-[#A5A5A5]">
          Brands can draft structured campaign briefs from plain ideas and review
          every field before publishing. Creators can open any campaign to apply.
        </p>
      </div>

      {/* AI Campaign Assistant */}
      <CrimsonCard className="p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <Sparkles className="h-4 w-4 text-[#E62429]" />
            AI Campaign Assistant (For Brands)
          </h2>
          <AIGeneratedBadge label="Human Approval Required" />
        </div>

        <form onSubmit={generateCampaign} className="space-y-3">
          <textarea
            rows={2}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="Describe your product, target creators, platform, and goal..."
            className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] p-3 text-sm text-white focus:border-[#E62429] focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-3">
            <PrimaryButton type="submit" disabled={loadingAI}>
              <Sparkles className="h-4 w-4" />
              {loadingAI ? "Drafting Campaign..." : "Generate Campaign Brief"}
            </PrimaryButton>
            {message && <span className="text-xs text-[#E62429]">{message}</span>}
          </div>
        </form>

        {draft && (
          <div className="mt-6 space-y-4 border-t border-[#C8102E]/25 pt-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-[#BFC3C7]">
                  Campaign Title
                </label>
                <input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#BFC3C7]">
                  Target Category
                </label>
                <input
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs text-[#BFC3C7]">
                Campaign Brief
              </label>
              <textarea
                rows={3}
                value={draft.brief}
                onChange={(e) => setDraft({ ...draft, brief: e.target.value })}
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] p-3 text-xs text-white"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3 text-xs">
              <div className="rounded-lg border border-[#C8102E]/25 bg-[#111111] p-3">
                <p className="font-semibold text-[#BFC3C7]">Platforms &amp; Deliverables</p>
                <p className="mt-1 text-white">{draft.requiredPlatforms.join(", ")}</p>
                <ul className="mt-1 list-disc pl-4 text-[#A5A5A5]">
                  {draft.deliverables.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-[#C8102E]/25 bg-[#111111] p-3">
                <p className="font-semibold text-[#BFC3C7]">Platform Budget Guidance</p>
                <p className="mt-1 text-sm font-bold text-[#E62429]">
                  ₹{draft.budgetGuidance.min.toLocaleString("en-IN")} – ₹
                  {draft.budgetGuidance.max.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-[#A5A5A5]">{draft.budgetGuidance.rationale}</p>
              </div>
              <div className="rounded-lg border border-[#C8102E]/25 bg-[#111111] p-3">
                <p className="font-semibold text-[#BFC3C7]">Timeline &amp; Criteria</p>
                <p className="mt-1 text-white">{draft.timeline}</p>
                <p className="mt-1 text-[#A5A5A5]">{draft.selectionCriteria}</p>
              </div>
            </div>

            <label className="flex items-center gap-2.5 rounded-lg border border-[#E62429]/45 bg-[#1A0D10] p-3 text-xs text-white">
              <input
                type="checkbox"
                checked={brandApproved}
                onChange={(e) => setBrandApproved(e.target.checked)}
                className="accent-[#E62429]"
              />
              I confirm that I have reviewed and approved all generated campaign details
              prior to publishing.
            </label>

            <div className="flex gap-3">
              <PrimaryButton type="button" onClick={publishDraft}>
                <PlusCircle className="h-4 w-4" />
                Approve &amp; Publish Campaign
              </PrimaryButton>
              <SecondaryButton type="button" onClick={() => setDraft(null)}>
                Discard Draft
              </SecondaryButton>
            </div>
          </div>
        )}
      </CrimsonCard>

      {/* Active Campaigns List with Sliding Filter Tabs & Stagger */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-white">Active Campaigns</h2>
        <FilterTabs
          options={CAMPAIGN_TABS}
          value={platformFilter}
          layoutId="campaigns-platform-tab"
          onChange={setPlatformFilter}
        />
      </div>

      {loadingList ? (
        <CrimsonSkeletonGrid count={2} />
      ) : (
        <StaggerSection className="grid gap-5 md:grid-cols-2">
          {campaigns
            .filter(
              (c) =>
                !platformFilter ||
                c.requiredPlatforms.some(
                  (p) => p.toLowerCase() === platformFilter.toLowerCase()
                )
            )
            .map((c) => (
              <StaggerItem key={c.id}>
                <CrimsonCard className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <SilverBadge>{c.category}</SilverBadge>
                      {c.aiAssisted && <AIGeneratedBadge label="AI-Assisted Brief" />}
                    </div>
                    <h2 className="mt-3 text-xl font-bold text-white">{c.title}</h2>
                    <p className="mt-1 text-xs text-[#D4D4D8]">
                      By {c.brandName} • {c.targetLocation || "Pan-India"}
                    </p>
                    <p className="mt-3 text-sm text-[#A1A1AA]">{c.description}</p>
                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <SilverBadge>
                        Budget: ₹{c.budgetMin.toLocaleString("en-IN")} – ₹
                        {c.budgetMax.toLocaleString("en-IN")}
                      </SilverBadge>
                      <SilverBadge>{c.requiredPlatforms.join(", ")}</SilverBadge>
                      <SilverBadge>{c.preferredLanguages.join(", ")}</SilverBadge>
                    </div>
                  </div>

                  <div className="mt-5 border-t border-white/10 pt-4">
                    <Link
                      href={`/campaigns/${c.id}`}
                      className="cc-sheen-btn inline-flex items-center gap-1.5 rounded-lg border border-[#EF4444]/60 bg-gradient-to-b from-[#EF4444] via-[#DC2626] to-[#991B1B] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(220,38,38,0.25)] hover:brightness-110"
                    >
                      View Details &amp; Apply with AI
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </CrimsonCard>
              </StaggerItem>
            ))}
        </StaggerSection>
      )}
    </div>
  );
}
