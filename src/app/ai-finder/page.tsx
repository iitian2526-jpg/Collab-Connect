"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Download,
  MessageSquare,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import { StaggerItem, StaggerSection } from "@/components/motion/MotionSections";
import { ConnectButton } from "@/components/ui/ConnectButton";
import { CrimsonSkeletonGrid } from "@/components/ui/CrimsonSkeleton";
import { escapeCsvCell } from "@/lib/security/sanitize";
import {
  AIGeneratedBadge,
  CrimsonCard,
  PrimaryButton,
  SecondaryButton,
  SilverBadge,
  VerifiedDataBadge,
} from "@/components/ui/Primitives";
import { ReportInaccuracyButton } from "@/components/ai/ReportInaccuracyButton";
import type { CreatorMatchResult, DiscoveryResponse } from "@/lib/ai/services/creator-matching";

const DEFAULT_QUERY =
  "I need 5 Instagram creators from Maharashtra who create technology content, have an audience interested in gadgets, speak Hindi or Marathi, and fit within my campaign budget.";

const REFINEMENT_CHIPS = [
  "Show me more creators under ₹5,000.",
  "Only show creators from Pune.",
  "Prioritize YouTube creators.",
  "Find creators with technology review portfolios.",
];

export default function AIFinderPage() {
  const [query, setQuery] = useState(DEFAULT_QUERY);
  const [refinements, setRefinements] = useState<string[]>([]);
  const [followUp, setFollowUp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiscoveryResponse | null>(null);
  const [fallbackMatches, setFallbackMatches] = useState<CreatorMatchResult[]>([]);
  const [shortlisted, setShortlisted] = useState<string[]>([]);

  async function runSearch(nextQuery: string, nextRefinements: string[]) {
    setLoading(true);
    setError(null);
    setFallbackMatches([]);
    try {
      const res = await fetch("/api/ai/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: nextQuery, refinements: nextRefinements }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "AI Finder is temporarily unavailable.");
        if (Array.isArray(data.fallbackMatches)) {
          setFallbackMatches(data.fallbackMatches);
        }
        return;
      }
      setResult(data);
    } catch {
      setError("Network error while reaching AI Creator Finder. Try standard search.");
    } finally {
      setLoading(false);
    }
  }

  async function handleShortlist(creatorId: string) {
    const res = await fetch("/api/shortlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creatorId, notes: "Added from AI Creator Finder" }),
    });
    if (res.ok) {
      setShortlisted((prev) => (prev.includes(creatorId) ? prev : [...prev, creatorId]));
    }
  }

  async function handleContactSignal(creatorId: string) {
    await fetch("/api/ai/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signalType: "contact", creatorId }),
    });
  }

  const displayedMatches = result?.matches ?? fallbackMatches;

  function exportSafeCsv() {
    if (displayedMatches.length === 0) return;
    const headers = [
      "Creator Name",
      "Match Score %",
      "Location",
      "Platform",
      "Followers",
      "Starting Price (INR)",
      "Budget Fit",
    ];
    const rows = displayedMatches.map((m) =>
      [
        escapeCsvCell(m.creator.fullName),
        escapeCsvCell(m.matchScore),
        escapeCsvCell(m.creator.location),
        escapeCsvCell(m.creator.primaryPlatform),
        escapeCsvCell(m.creator.followerCount),
        escapeCsvCell(m.creator.startingPrice ?? "N/A"),
        escapeCsvCell(m.budgetCompatibility),
      ].join(",")
    );
    const csv = [headers.map(escapeCsvCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "collabconnect-creator-matches.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <AIGeneratedBadge label="AI Creator Discovery" />
          <h1 className="cc-silver-text mt-2 text-3xl font-bold">
            AI Creator Finder — Natural Language Matching
          </h1>
          <p className="mt-1 text-sm text-[#A5A5A5]">
            Matches strictly against real database creator records with explainable,
            configurable scoring. Never invents stats or availability.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {displayedMatches.length > 0 && (
            <SecondaryButton type="button" onClick={exportSafeCsv}>
              <Download className="h-3.5 w-3.5 text-[#E62429]" />
              Export Matches (CSV)
            </SecondaryButton>
          )}
          <Link
            href="/creators"
            className="rounded-lg border border-[#BFC3C7]/30 bg-[#111111] px-4 py-2 text-xs font-medium text-[#BFC3C7] hover:text-white"
          >
            Switch to Standard Search
          </Link>
        </div>
      </div>

      {/* Query Input & Conversational Refinements */}
      <CrimsonCard>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setRefinements([]);
            runSearch(query, []);
          }}
          className="space-y-4"
        >
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#BFC3C7]">
            Describe Your Ideal Creators
          </label>
          <textarea
            rows={3}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-[#C8102E]/40 bg-[#111111] p-3 text-sm text-white placeholder-[#A5A5A5] focus:border-[#E62429] focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-3">
            <PrimaryButton type="submit" disabled={loading}>
              <Sparkles className="h-4 w-4" />
              {loading ? "Analyzing Real Profiles..." : "Find Matching Creators"}
            </PrimaryButton>
            {refinements.length > 0 && (
              <SecondaryButton
                type="button"
                onClick={() => {
                  setRefinements([]);
                  runSearch(query, []);
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Refinements
              </SecondaryButton>
            )}
          </div>
        </form>

        {/* Conversational Refinement Bar */}
        <div className="mt-5 border-t border-[#C8102E]/25 pt-4">
          <p className="mb-2 text-xs font-semibold text-[#BFC3C7]">
            Refine Results with AI Chat
          </p>
          <div className="mb-3 flex flex-wrap gap-2">
            {REFINEMENT_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={loading}
                onClick={() => {
                  const updated = [...refinements, chip];
                  setRefinements(updated);
                  runSearch(query, updated);
                }}
                className="rounded-full border border-[#C8102E]/35 bg-[#111111] px-3 py-1 text-xs text-[#BFC3C7] transition hover:border-[#E62429] hover:text-white"
              >
                + {chip}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!followUp.trim()) return;
              const updated = [...refinements, followUp.trim()];
              setRefinements(updated);
              setFollowUp("");
              runSearch(query, updated);
            }}
            className="flex gap-2"
          >
            <input
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
              placeholder='Refine (e.g., "Only Pune creators under ₹5,000")'
              className="flex-1 rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-xs text-white focus:border-[#E62429] focus:outline-none"
            />
            <SecondaryButton type="submit" disabled={loading}>
              <Send className="h-3.5 w-3.5 text-[#E62429]" />
              Refine
            </SecondaryButton>
          </form>

          {refinements.length > 0 && (
            <p className="mt-2 text-xs text-[#A5A5A5]">
              Active refinements: {refinements.join(" → ")}
            </p>
          )}
        </div>
      </CrimsonCard>

      {/* Error + Deterministic Fallback Notice */}
      {error && (
        <CrimsonCard className="border-[#E62429]/60 bg-[#1A0A0D]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-[#E62429]" />
            <div>
              <p className="text-sm font-semibold text-white">{error}</p>
              <p className="mt-1 text-xs text-[#A5A5A5]">
                Showing deterministic standard search results below so your workflow is
                uninterrupted.
              </p>
            </div>
          </div>
        </CrimsonCard>
      )}

      {/* Interpreted Structured Filters */}
      {result && (
        <CrimsonCard>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <AIGeneratedBadge label={result.aiGeneratedLabel} />
              <SilverBadge>
                Engine: {result.provider} ({result.model})
              </SilverBadge>
              {result.usedFallback && (
                <SilverBadge>Fallback active: {result.fallbackReason}</SilverBadge>
              )}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {result.filters.niche && <SilverBadge>Niche: {result.filters.niche}</SilverBadge>}
            {result.filters.location && (
              <SilverBadge>Location: {result.filters.location}</SilverBadge>
            )}
            {result.filters.platform && (
              <SilverBadge>Platform: {result.filters.platform}</SilverBadge>
            )}
            {result.filters.languages.length > 0 && (
              <SilverBadge>Languages: {result.filters.languages.join(", ")}</SilverBadge>
            )}
            {result.filters.maxBudget && (
              <SilverBadge>
                Budget ≤ ₹{result.filters.maxBudget.toLocaleString("en-IN")}
              </SilverBadge>
            )}
          </div>
        </CrimsonCard>
      )}

      {/* Match Results */}
      {loading ? (
        <CrimsonSkeletonGrid count={3} />
      ) : (
        <StaggerSection className="space-y-4">
          {displayedMatches.map((m) => (
            <StaggerItem key={m.creator.userId}>
              <CrimsonCard className="p-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row">
              <div className="space-y-3 lg:w-2/3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-lg border border-[#E62429]/60 bg-[#8B0000]/40 px-3 py-1 text-sm font-extrabold text-white">
                    {m.matchScore}% Match
                  </span>
                  <h2 className="text-xl font-bold text-white">{m.creator.fullName}</h2>
                  {m.creator.engagementVerified ? (
                    <VerifiedDataBadge />
                  ) : (
                    <SilverBadge>Self-Reported Engagement</SilverBadge>
                  )}
                </div>

                <p className="text-xs text-[#BFC3C7]">
                  {m.creator.headline} • {m.creator.location} •{" "}
                  {m.creator.primaryPlatform} (
                  {m.creator.followerCount.toLocaleString("en-IN")} followers) • Speaks{" "}
                  {m.creator.languages.join(", ")}
                </p>

                <div className="grid gap-3 pt-1 sm:grid-cols-2">
                  <div className="rounded-lg border border-[#C8102E]/20 bg-[#111111] p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#BFC3C7]">
                      Why Matched &amp; Strengths
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-white/90">
                      {m.reasons.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                      {m.strengths.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-[#C8102E]/20 bg-[#111111] p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#BFC3C7]">
                      Limitations &amp; Budget Fit
                    </p>
                    <p className="mt-1.5 text-xs font-semibold text-[#E62429]">
                      {m.budgetCompatibility}
                    </p>
                    {m.limitations.length > 0 ? (
                      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#A5A5A5]">
                        {m.limitations.map((lim) => (
                          <li key={lim}>{lim}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1.5 text-xs text-[#A5A5A5]">
                        No missing requirements detected.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-4 border-t border-[#C8102E]/20 pt-4 lg:w-1/3 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                <div>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#BFC3C7]">
                    Explainable Score Breakdown
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#A5A5A5]">
                    {Object.entries(m.scoreBreakdown).map(([k, v]) => (
                      <div
                        key={k}
                        className="flex justify-between rounded bg-[#111111] px-2 py-1"
                      >
                        <span className="capitalize">{k}</span>
                        <span className="font-semibold text-white">{v} pts</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <ConnectButton
                      idleLabel="Connect"
                      connectedLabel="Connected ✓"
                      initialConnected={shortlisted.includes(m.creator.userId)}
                      onToggle={() => handleShortlist(m.creator.userId)}
                    />
                    <Link
                      href={m.profileUrl}
                      className="rounded-lg border border-white/15 bg-[#0A0A0C] px-3 py-2 text-xs font-semibold text-white hover:border-[#EF4444]/60"
                    >
                      Direct Profile
                    </Link>
                    <Link
                      href="/messages"
                      onClick={() => handleContactSignal(m.creator.userId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0F0F12] px-3 py-2 text-xs text-[#D4D4D8] hover:text-white"
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Contact
                    </Link>
                  </div>

                  <ReportInaccuracyButton
                    contextType="creator_match"
                    targetId={m.creator.userId}
                  />
                </div>
              </div>
            </div>
              </CrimsonCard>
            </StaggerItem>
          ))}
        </StaggerSection>
      )}
    </div>
  );
}
