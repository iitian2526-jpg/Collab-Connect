"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, MessageSquare, Sparkles } from "lucide-react";
import {
  AIGeneratedBadge,
  CrimsonCard,
  SecondaryButton,
  SilverBadge,
} from "@/components/ui/Primitives";
import type { ApplicationRecord } from "@/types/collabconnect";

export default function ApplicationsPage() {
  const [apps, setApps] = useState<ApplicationRecord[]>([]);
  const [role, setRole] = useState<string>("brand");

  async function load() {
    const [aRes, sRes] = await Promise.all([
      fetch("/api/applications"),
      fetch("/api/auth/session"),
    ]);
    const aData = await aRes.json();
    const sData = await sRes.json();
    setApps(aData.applications ?? []);
    setRole(sData.user?.role ?? "brand");
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(
    applicationId: string,
    status: ApplicationRecord["status"]
  ) {
    await fetch("/api/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ applicationId, status }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <SilverBadge className="mb-2">Workflow</SilverBadge>
        <h1 className="cc-silver-text text-3xl font-bold">
          Applications &amp; Offers
        </h1>
        <p className="mt-1 text-sm text-[#A5A5A5]">
          Review proposals, accept offers to open a collaboration workspace, and track
          completed collaborations.
        </p>
      </div>

      <div className="space-y-4">
        {apps.length === 0 && (
          <CrimsonCard>
            <p className="text-sm text-[#A5A5A5]">
              No applications visible for the active account yet.
            </p>
          </CrimsonCard>
        )}

        {apps.map((app) => (
          <CrimsonCard key={app.id} className="p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-white">
                    {app.creatorName}
                  </h2>
                  <SilverBadge>{app.status}</SilverBadge>
                  {app.aiAssisted && <AIGeneratedBadge label="AI-Assisted Pitch" />}
                </div>
                <p className="text-xs text-[#E62429] font-semibold">
                  Proposed Rate: ₹{app.proposedPrice.toLocaleString("en-IN")}
                </p>
                <p className="text-sm text-white/90 whitespace-pre-line">
                  {app.pitch}
                </p>
                {app.questions.length > 0 && (
                  <p className="text-xs text-[#A5A5A5]">
                    Questions: {app.questions.join(" | ")}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {(role === "brand" || role === "admin") && (
                  <>
                    <SecondaryButton
                      type="button"
                      onClick={() => updateStatus(app.id, "shortlisted")}
                      className="px-3 py-1.5 text-xs"
                    >
                      Shortlist
                    </SecondaryButton>
                    <button
                      type="button"
                      onClick={() => updateStatus(app.id, "accepted")}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#C8102E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#E62429]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept Offer
                    </button>
                    <SecondaryButton
                      type="button"
                      onClick={() => updateStatus(app.id, "completed")}
                      className="px-3 py-1.5 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[#BFC3C7]" />
                      Mark Completed
                    </SecondaryButton>
                  </>
                )}
                <Link
                  href="/messages"
                  className="inline-flex items-center gap-1 rounded-lg border border-[#BFC3C7]/30 bg-[#111111] px-3 py-1.5 text-xs text-[#BFC3C7] hover:text-white"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Collaboration Chat
                </Link>
              </div>
            </div>
          </CrimsonCard>
        ))}
      </div>
    </div>
  );
}
