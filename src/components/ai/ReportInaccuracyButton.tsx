"use client";

import React, { useState } from "react";
import { Flag, ThumbsUp } from "lucide-react";

export function ReportInaccuracyButton({
  contextType,
  targetId,
}: {
  contextType:
    | "creator_match"
    | "campaign_match"
    | "profile_suggestion"
    | "proposal"
    | "collaboration";
  targetId: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState<string | null>(null);

  async function sendFeedback(rating: "helpful" | "inaccurate", text = "") {
    const res = await fetch("/api/ai/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contextType,
        targetId,
        rating,
        reason: text,
      }),
    });
    if (res.ok) {
      setSubmitted(
        rating === "helpful"
          ? "Thanks — marked helpful."
          : "Reported for review."
      );
      setOpen(false);
      setReason("");
    }
  }

  if (submitted) {
    return <span className="text-[11px] text-[#BFC3C7]">{submitted}</span>;
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => sendFeedback("helpful", "Relevant recommendation")}
          className="inline-flex items-center gap-1 rounded border border-[#BFC3C7]/25 bg-[#111111] px-2 py-1 text-[11px] text-[#BFC3C7] hover:border-[#BFC3C7]/60 hover:text-white"
        >
          <ThumbsUp className="h-3 w-3" />
          Helpful
        </button>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded border border-[#C8102E]/35 bg-[#111111] px-2 py-1 text-[11px] text-[#A5A5A5] hover:border-[#E62429] hover:text-white"
        >
          <Flag className="h-3 w-3 text-[#E62429]" />
          Report Inaccurate
        </button>
      </div>
      {open && (
        <div className="flex gap-2">
          <input
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="What was inaccurate?"
            className="flex-1 rounded border border-[#C8102E]/35 bg-[#080808] px-2.5 py-1 text-xs text-white focus:border-[#E62429] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => sendFeedback("inaccurate", reason)}
            className="rounded bg-[#C8102E] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#E62429]"
          >
            Submit
          </button>
        </div>
      )}
    </div>
  );
}
