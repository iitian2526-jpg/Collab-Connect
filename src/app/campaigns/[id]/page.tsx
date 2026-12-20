"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Send, Sparkles } from "lucide-react";
import {
  AIGeneratedBadge,
  CrimsonCard,
  PrimaryButton,
  SecondaryButton,
  SilverBadge,
} from "@/components/ui/Primitives";
import type { ProposalGenerationOutput } from "@/lib/ai/schemas";
import type { CampaignRecord } from "@/types/collabconnect";

export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<CampaignRecord | null>(null);
  const [pitch, setPitch] = useState("");
  const [proposedPrice, setProposedPrice] = useState(4500);
  const [questions, setQuestions] = useState<string[]>([]);
  const [missingReqs, setMissingReqs] = useState<string[]>([]);
  const [relevantExp, setRelevantExp] = useState<string[]>([]);
  const [aiAssisted, setAiAssisted] = useState(false);
  const [creatorApproved, setCreatorApproved] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/campaigns")
      .then((r) => r.json())
      .then((d) => {
        const found = (d.campaigns ?? []).find(
          (c: CampaignRecord) => c.id === params.id
        );
        if (found) {
          setCampaign(found);
          setProposedPrice(found.budgetMin);
        }
      });
  }, [params.id]);

  async function draftProposal() {
    if (!campaign) return;
    setLoadingAI(true);
    setStatus(null);
    try {
      const res = await fetch("/api/ai/proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId: campaign.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus(data.error ?? "Switch to a Creator persona to generate a proposal.");
        return;
      }
      const draft: ProposalGenerationOutput = data.draft;
      setPitch(draft.pitch);
      setQuestions(draft.suggestedQuestions);
      setMissingReqs(draft.missingRequirements);
      setRelevantExp(draft.relevantExperience);
      if (draft.recommendedPrice) setProposedPrice(draft.recommendedPrice);
      setAiAssisted(true);
      setCreatorApproved(false);
    } finally {
      setLoadingAI(false);
    }
  }

  async function submitProposal(e: React.FormEvent) {
    e.preventDefault();
    if (!campaign) return;
    setStatus(null);
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        campaignId: campaign.id,
        pitch,
        proposedPrice: Number(proposedPrice),
        questions,
        missingRequirements: missingReqs,
        aiAssisted,
        creatorApproved,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus(data.error ?? "Could not submit proposal.");
      return;
    }
    setStatus("Proposal submitted! View it in Applications & Offers.");
  }

  if (!campaign) {
    return (
      <div className="text-sm text-[#A5A5A5]">
        Loading campaign details...{" "}
        <Link href="/campaigns" className="text-[#E62429] underline">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/campaigns"
        className="inline-flex items-center gap-1.5 text-xs text-[#BFC3C7] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Campaigns
      </Link>

      <CrimsonCard className="p-6">
        <div className="flex flex-wrap items-center gap-2">
          <SilverBadge>{campaign.category}</SilverBadge>
          <SilverBadge>{campaign.requiredPlatforms.join(", ")}</SilverBadge>
          <SilverBadge>
            ₹{campaign.budgetMin.toLocaleString("en-IN")} – ₹
            {campaign.budgetMax.toLocaleString("en-IN")}
          </SilverBadge>
        </div>
        <h1 className="cc-silver-text mt-3 text-3xl font-bold">{campaign.title}</h1>
        <p className="mt-1 text-xs text-[#A5A5A5]">
          Brand: {campaign.brandName} • Timeline: {campaign.timeline}
        </p>
        <p className="mt-4 text-sm text-white/90">{campaign.description}</p>
        <div className="mt-4 grid gap-4 border-t border-[#C8102E]/20 pt-4 sm:grid-cols-2 text-xs">
          <div>
            <p className="font-semibold text-[#BFC3C7]">Deliverables</p>
            <ul className="mt-1 list-disc pl-4 text-[#A5A5A5]">
              {campaign.deliverables.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold text-[#BFC3C7]">Content Requirements</p>
            <p className="mt-1 text-[#A5A5A5]">{campaign.contentRequirements}</p>
          </div>
        </div>
      </CrimsonCard>

      {/* AI Proposal Assistant */}
      <CrimsonCard className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
              <Sparkles className="h-4 w-4 text-[#E62429]" />
              Apply with AI Proposal Assistant (For Creators)
            </h2>
            <p className="text-xs text-[#A5A5A5]">
              Reads this campaign + your real profile &amp; portfolio. Never invents stats.
            </p>
          </div>
          <SecondaryButton type="button" onClick={draftProposal} disabled={loadingAI}>
            <Sparkles className="h-3.5 w-3.5 text-[#E62429]" />
            {loadingAI ? "Drafting..." : "Draft Personalized Proposal"}
          </SecondaryButton>
        </div>

        {missingReqs.length > 0 && (
          <div className="mb-4 rounded-lg border border-[#E62429]/50 bg-[#1A0A0D] p-3 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-[#E62429]">
              <AlertCircle className="h-4 w-4" />
              Missing / Mismatched Requirements Highlighted
            </p>
            <ul className="mt-1 list-disc pl-5 text-[#A5A5A5]">
              {missingReqs.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}

        {relevantExp.length > 0 && (
          <div className="mb-4 rounded-lg border border-[#C8102E]/25 bg-[#111111] p-3 text-xs">
            <p className="font-semibold text-[#BFC3C7]">
              Matched Experience From Your Real Portfolio
            </p>
            <ul className="mt-1 list-disc pl-5 text-[#A5A5A5]">
              {relevantExp.map((exp) => (
                <li key={exp}>{exp}</li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={submitProposal} className="space-y-4">
          {aiAssisted && <AIGeneratedBadge label="Editable AI Proposal Draft" />}

          <div>
            <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
              Proposal Pitch
            </label>
            <textarea
              required
              rows={5}
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
              placeholder="Write your personalized proposal or generate an AI draft above..."
              className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] p-3 text-sm text-white focus:border-[#E62429] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                Proposed Price (₹ INR)
              </label>
              <input
                type="number"
                value={proposedPrice}
                onChange={(e) => setProposedPrice(Number(e.target.value))}
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                Suggested Questions for Brand
              </label>
              <p className="rounded-lg border border-[#C8102E]/20 bg-[#111111] p-2 text-xs text-[#A5A5A5]">
                {questions.length > 0
                  ? questions.join(" • ")
                  : "Generate a draft to see suggested clarifying questions."}
              </p>
            </div>
          </div>

          {aiAssisted && (
            <label className="flex items-center gap-2.5 rounded-lg border border-[#E62429]/45 bg-[#1A0D10] p-3 text-xs text-white">
              <input
                type="checkbox"
                checked={creatorApproved}
                onChange={(e) => setCreatorApproved(e.target.checked)}
                className="accent-[#E62429]"
              />
              I reviewed and edited this AI-assisted proposal, and approve submitting it.
            </label>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <PrimaryButton type="submit">
              <Send className="h-4 w-4" />
              Submit Proposal
            </PrimaryButton>
            {status && <span className="text-xs text-[#BFC3C7]">{status}</span>}
          </div>
        </form>
      </CrimsonCard>
    </div>
  );
}
