"use client";

import React, { useState } from "react";
import { Shield } from "lucide-react";
import { CrimsonCard } from "@/components/ui/Primitives";

export function PrivacyOptOutToggle({
  initialOptIn,
}: {
  initialOptIn: boolean;
}) {
  const [optIn, setOptIn] = useState(initialOptIn);
  const [saving, setSaving] = useState(false);

  async function toggle() {
    const next = !optIn;
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiPersonalizationOptIn: next }),
      });
      if (res.ok) setOptIn(next);
    } finally {
      setSaving(false);
    }
  }

  return (
    <CrimsonCard>
      <div className="flex items-start gap-3">
        <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#E62429]" />
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              AI Personalization Privacy
            </h3>
            <button
              type="button"
              disabled={saving}
              onClick={toggle}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                optIn
                  ? "bg-[#C8102E] text-white"
                  : "border border-[#BFC3C7]/40 bg-[#111111] text-[#A5A5A5]"
              }`}
            >
              {optIn ? "Enabled" : "Opted Out"}
            </button>
          </div>
          <p className="text-xs text-[#A5A5A5]">
            When enabled, non-sensitive public profile categories, search filters,
            and completed collaboration outcomes help rank recommendations. Private
            messages, passwords, and payment details are never used.
          </p>
        </div>
      </div>
    </CrimsonCard>
  );
}
