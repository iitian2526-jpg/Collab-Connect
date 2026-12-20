"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bot,
  Eraser,
  Loader2,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { AIGeneratedBadge } from "@/components/ui/Primitives";
import type { UserRole } from "@/types/collabconnect";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  actionHref?: string;
  actionLabel?: string;
}

const BRAND_SUGGESTIONS = [
  "Find 5 Instagram tech creators in Maharashtra speaking Hindi or Marathi",
  "Show me creators from Pune under ₹5,000",
  "Help draft a campaign brief for our gadget launch",
];

const CREATOR_SUGGESTIONS = [
  "Help build my creator bio and headline",
  "What should I improve on my profile?",
  "Draft a proposal for a tech campaign",
];

export function AIChatDrawer({ userRole }: { userRole: UserRole }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refinements, setRefinements] = useState<string[]>([]);
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: "welcome",
      role: "assistant",
      text:
        userRole === "creator"
          ? "Hi! I can help you draft an editable bio, audit your profile checklist, find campaigns, or prepare proposals. All outputs require your approval."
          : "Hi! Describe the creators or campaign brief you need. I search real database profiles with explainable match scores.",
    },
  ]);

  const suggestions =
    userRole === "creator" ? CREATOR_SUGGESTIONS : BRAND_SUGGESTIONS;

  async function handleSend(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setError(null);
    setInput("");
    setTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: trimmed },
    ]);
    setLoading(true);

    try {
      const lower = trimmed.toLowerCase();

      if (
        userRole === "creator" ||
        lower.includes("bio") ||
        lower.includes("profile") ||
        lower.includes("improve")
      ) {
        const res = await fetch("/api/ai/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contentFocus: trimmed,
            skills: "Short-form video, Product storytelling",
            interests: trimmed,
            experienceSummary: "Real creator portfolio",
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Profile assistant unavailable.");
          return;
        }
        const pendingItems = (data.draft?.improvementChecklist ?? [])
          .filter((i: { completed: boolean }) => !i.completed)
          .slice(0, 2)
          .map((i: { label: string }) => i.label);

        setTurns((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: `AI-Generated Bio Draft: "${data.draft?.bio}"\n\nNext profile improvements: ${
              pendingItems.length > 0
                ? pendingItems.join("; ")
                : "Your core checklist looks solid!"
            }`,
            actionHref: "/ai-profile",
            actionLabel: "Edit & Approve in AI Profile Builder",
          },
        ]);
      } else if (lower.includes("campaign") || lower.includes("brief")) {
        const res = await fetch("/api/ai/campaign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idea: trimmed }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Campaign assistant unavailable.");
          return;
        }
        setTurns((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: `AI-Generated Brief Draft: "${data.draft?.title}"\nBudget Guidance: ₹${data.draft?.budgetGuidance?.min?.toLocaleString(
              "en-IN"
            )} – ₹${data.draft?.budgetGuidance?.max?.toLocaleString("en-IN")}`,
            actionHref: "/campaigns",
            actionLabel: "Review & Publish in Campaigns",
          },
        ]);
      } else {
        const nextRefinements =
          refinements.length > 0 ? [...refinements, trimmed] : [];
        const baseQuery = refinements.length > 0 ? refinements[0] : trimmed;
        if (refinements.length === 0) setRefinements([trimmed]);
        else setRefinements(nextRefinements);

        const res = await fetch("/api/ai/discover", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: baseQuery,
            refinements: nextRefinements.slice(1),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "AI discovery unavailable.");
          return;
        }
        const topNames = (data.matches ?? [])
          .slice(0, 3)
          .map(
            (m: { creator: { fullName: string }; matchScore: number }) =>
              `${m.creator.fullName} (${m.matchScore}%)`
          )
          .join(", ");
        setTurns((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: `Top real database matches: ${
              topNames || "No close matches found"
            }.`,
            actionHref: "/ai-finder",
            actionLabel: "Open Full Breakdown in AI Finder",
          },
        ]);
      }
    } catch {
      setError("Network error while contacting AI assistant.");
    } finally {
      setLoading(false);
    }
  }

  function clearContext() {
    setRefinements([]);
    setError(null);
    setTurns([
      {
        id: "reset",
        role: "assistant",
        text: "Conversation context cleared. How can I assist you next?",
      },
    ]);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[#E62429]/70 bg-gradient-to-b from-[#E62429] via-[#C8102E] to-[#8B0000] px-4 py-3 text-xs font-semibold text-white shadow-[0_0_28px_rgba(200,16,46,0.48)] transition hover:brightness-110"
          aria-label="Open CollabConnect AI Assistant"
        >
          <Sparkles className="h-4 w-4" />
          AI Assistant
        </button>
      ) : (
        <div className="flex h-[480px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#C8102E]/60 bg-[#0D0D0D] shadow-[0_0_42px_rgba(139,0,0,0.45)]">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#C8102E]/30 bg-[#111111] px-4 py-3">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-[#E62429]" />
              <span className="text-sm font-bold text-white">
                CollabConnect AI
              </span>
              <AIGeneratedBadge label="Drafts Only" />
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearContext}
                title="Clear conversation context"
                className="rounded p-1.5 text-[#A5A5A5] hover:bg-[#171717] hover:text-white"
              >
                <Eraser className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Assistant"
                className="rounded p-1.5 text-[#A5A5A5] hover:bg-[#171717] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
            {turns.map((t) => (
              <div
                key={t.id}
                className={`rounded-xl p-3 ${
                  t.role === "user"
                    ? "ml-6 border border-[#E62429]/45 bg-[#8B0000]/25 text-white"
                    : "mr-4 border border-[#C8102E]/25 bg-[#171717] text-white/90"
                }`}
              >
                <p className="whitespace-pre-line leading-relaxed">{t.text}</p>
                {t.actionHref && (
                  <Link
                    href={t.actionHref}
                    onClick={() => setOpen(false)}
                    className="mt-2 inline-block font-semibold text-[#E62429] hover:underline"
                  >
                    {t.actionLabel} →
                  </Link>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#BFC3C7]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E62429]" />
                Thinking with real marketplace context...
              </div>
            )}
            {error && <p className="text-xs text-[#E62429]">{error}</p>}
          </div>

          {/* Suggestions */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-[#C8102E]/20 bg-[#111111] px-3 py-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleSend(s)}
                className="shrink-0 rounded-full border border-[#C8102E]/35 bg-[#171717] px-2.5 py-1 text-[11px] text-[#BFC3C7] hover:border-[#E62429] hover:text-white"
              >
                {s.slice(0, 34)}...
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex gap-2 border-t border-[#C8102E]/30 bg-[#080808] p-2.5"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask AI to find creators, build bio, or draft brief..."
              className="flex-1 rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-1.5 text-xs text-white focus:border-[#E62429] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#C8102E] px-3 py-1.5 text-white hover:bg-[#E62429] disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
