"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Circle, Save, Sparkles } from "lucide-react";
import {
  AIGeneratedBadge,
  CrimsonCard,
  PrimaryButton,
  SilverBadge,
  VerifiedDataBadge,
} from "@/components/ui/Primitives";
import type { ProfileGenerationOutput } from "@/lib/ai/schemas";

export default function AIProfileBuilderPage() {
  const [contentFocus, setContentFocus] = useState("Technology & Gadget Reviews");
  const [skills, setSkills] = useState("Short-form Video, Audio Testing, Camera Comparisons");
  const [interests, setInterests] = useState("Smartphones, TWS earbuds, smartwatches");
  const [experienceSummary, setExperienceSummary] = useState(
    "Hands-on consumer tech reviews in Pune"
  );
  const [targetBrands, setTargetBrands] = useState("Consumer electronics and mobile accessory brands");

  const [checklist, setChecklist] = useState<
    ProfileGenerationOutput["improvementChecklist"]
  >([]);
  const [draft, setDraft] = useState<ProfileGenerationOutput | null>(null);
  const [approved, setApproved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ai/profile")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.checklist)) setChecklist(d.checklist);
      })
      .catch(() => undefined);
  }, []);

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);
    setApproved(false);
    try {
      const res = await fetch("/api/ai/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentFocus,
          skills,
          interests,
          experienceSummary,
          targetBrands,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error ?? "Could not generate profile draft.");
        return;
      }
      setDraft(data.draft);
      setChecklist(data.draft.improvementChecklist ?? []);
    } finally {
      setLoading(false);
    }
  }

  async function saveApprovedProfile() {
    if (!draft) return;
    setStatusMsg(null);
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headline: draft.headline,
        bio: draft.bio,
        intro: draft.intro,
        niche: draft.nicheDescription,
        categories: draft.categories,
        collabPitch: draft.collabPitch,
        brandIntroMessage: draft.brandIntroMessage,
        bioAiGenerated: true,
        creatorApproved: approved,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStatusMsg(data.error ?? "Approval required before saving.");
      return;
    }
    setStatusMsg(
      "Saved! Your approved profile edits are live and clearly labeled."
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <AIGeneratedBadge label="AI Profile Assistant" />
        <h1 className="cc-silver-text mt-2 text-3xl font-bold">
          AI Creator Profile Builder &amp; Improvement Coach
        </h1>
        <p className="mt-1 text-sm text-[#A5A5A5]">
          Answer a few questions to draft your bio, pitch, services, and brand intro.
          Nothing is published without your explicit edit &amp; approval.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Input Wizard */}
        <CrimsonCard className="lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-white">
            1. Tell AI About Your Content
          </h2>
          <form onSubmit={generate} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                Primary Content Niche &amp; Focus
              </label>
              <input
                value={contentFocus}
                onChange={(e) => setContentFocus(e.target.value)}
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white focus:border-[#E62429] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                Key Skills (comma-separated)
              </label>
              <input
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white focus:border-[#E62429] focus:outline-none"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                  Topics &amp; Interests
                </label>
                <input
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                  className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white focus:border-[#E62429] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                  Real Experience Summary
                </label>
                <input
                  value={experienceSummary}
                  onChange={(e) => setExperienceSummary(e.target.value)}
                  className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white focus:border-[#E62429] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                Target Brand Types
              </label>
              <input
                value={targetBrands}
                onChange={(e) => setTargetBrands(e.target.value)}
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white focus:border-[#E62429] focus:outline-none"
              />
            </div>

            <PrimaryButton type="submit" disabled={loading}>
              <Sparkles className="h-4 w-4" />
              {loading ? "Generating Editable Drafts..." : "Generate Profile Drafts"}
            </PrimaryButton>
          </form>
        </CrimsonCard>

        {/* Improvement Checklist */}
        <CrimsonCard>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Profile Improvement Checklist
            </h2>
            <VerifiedDataBadge label="Live Audit" />
          </div>
          <div className="space-y-2.5">
            {checklist.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2 rounded-lg border border-[#C8102E]/20 bg-[#111111] p-2.5 text-xs"
              >
                {item.completed ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#BFC3C7]" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#E62429]" />
                )}
                <span className="text-white/90">{item.label}</span>
              </div>
            ))}
          </div>
        </CrimsonCard>
      </div>

      {/* Editable AI Drafts + Human Approval Gate */}
      {draft && (
        <CrimsonCard className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AIGeneratedBadge label="Editable AI Draft" />
              <SilverBadge>Not Saved Yet</SilverBadge>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                Professional Headline
              </label>
              <input
                value={draft.headline}
                onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                Niche Description
              </label>
              <input
                value={draft.nicheDescription}
                onChange={(e) =>
                  setDraft({ ...draft, nicheDescription: e.target.value })
                }
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
              Creator Bio (Edit freely before publishing)
            </label>
            <textarea
              rows={3}
              value={draft.bio}
              onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
              className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] p-3 text-sm text-white"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                Collaboration Pitch
              </label>
              <textarea
                rows={3}
                value={draft.collabPitch}
                onChange={(e) => setDraft({ ...draft, collabPitch: e.target.value })}
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] p-3 text-xs text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#BFC3C7]">
                Brand Introduction Message
              </label>
              <textarea
                rows={3}
                value={draft.brandIntroMessage}
                onChange={(e) =>
                  setDraft({ ...draft, brandIntroMessage: e.target.value })
                }
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] p-3 text-xs text-white"
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#C8102E]/30 bg-[#111111] p-3.5 text-xs">
            <p className="font-semibold text-[#BFC3C7]">Sample Proposal Template</p>
            <p className="mt-1 text-[#A5A5A5]">{draft.sampleProposal}</p>
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-[#E62429]/45 bg-[#1A0D10] p-3 text-xs text-white">
            <input
              type="checkbox"
              checked={approved}
              onChange={(e) => setApproved(e.target.checked)}
              className="accent-[#E62429]"
            />
            I have reviewed and edited this AI-generated copy, verified that it contains no
            fabricated metrics or experience, and approve publishing it to my profile.
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <PrimaryButton type="button" onClick={saveApprovedProfile}>
              <Save className="h-4 w-4" />
              Save Approved Profile Changes
            </PrimaryButton>
            {statusMsg && <span className="text-xs text-[#BFC3C7]">{statusMsg}</span>}
          </div>
        </CrimsonCard>
      )}
    </div>
  );
}
