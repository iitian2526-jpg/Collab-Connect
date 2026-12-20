"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { CrimsonCard, SilverBadge } from "@/components/ui/Primitives";

interface HealthStatus {
  ok: boolean;
  security: Record<string, boolean>;
  integrations: {
    supabaseConfigured: boolean;
    activeAIProvider: string;
  };
}

const SECURITY_CONTROLS = [
  {
    title: "Content Security Policy (CSP) & Clickjacking Guard",
    detail:
      "Strict CSP headers, X-Frame-Options: DENY, object-src 'none', and X-Content-Type-Options: nosniff block embedded framing and script injection.",
  },
  {
    title: "CSRF Same-Origin Protection",
    detail:
      "Middleware verifies Origin/Host headers on all state-changing POST, PATCH, PUT, and DELETE API requests.",
  },
  {
    title: "HMAC-Signed HttpOnly Sessions",
    detail:
      "Session cookies are signed server-side with SHA-256 HMAC and constant-time verification so cookies cannot be forged in the browser.",
  },
  {
    title: "Two-Layer Rate Limiting & Quotas",
    detail:
      "IP-level API flood protection (90 req/min) plus per-user AI burst and daily tier quotas.",
  },
  {
    title: "Prompt-Injection & XSS Sanitization",
    detail:
      "User bios, campaign descriptions, and messages are stripped of HTML tags, validated with Zod, and wrapped in inert <untrusted_data> boundaries before AI processing.",
  },
  {
    title: "Row-Level Security (RLS) & Human Approval Gates",
    detail:
      "Private collaboration threads are strictly participant-scoped; AI cannot publish profiles/campaigns, approve deliverables, or trigger payments.",
  },
];

export default function SecurityCenterPage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => undefined);
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <SilverBadge className="mb-2">Defense-in-Depth</SilverBadge>
        <h1 className="cc-silver-text text-3xl font-bold">
          CollabConnect Security &amp; AI Trust Center
        </h1>
        <p className="mt-1 text-sm text-[#A5A5A5]">
          Automated security protections active across the platform and AI pipeline.
        </p>
      </div>

      {health && (
        <CrimsonCard className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#E62429]" />
              <span className="text-sm font-bold text-white">
                Live Security Health Check: Active
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <SilverBadge>
                AI Engine: {health.integrations.activeAIProvider}
              </SilverBadge>
              <SilverBadge>
                Supabase:{" "}
                {health.integrations.supabaseConfigured
                  ? "Connected"
                  : "Local Demo Mode"}
              </SilverBadge>
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(health.security).map(([k, active]) => (
              <div
                key={k}
                className="flex items-center gap-2 rounded-lg border border-[#C8102E]/25 bg-[#111111] px-3 py-2 text-xs text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#E62429]" />
                <span>{k}</span>
                <span className="ml-auto text-[10px] text-[#BFC3C7]">
                  {active ? "ON" : "OFF"}
                </span>
              </div>
            ))}
          </div>
        </CrimsonCard>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        {SECURITY_CONTROLS.map((ctrl) => (
          <CrimsonCard key={ctrl.title}>
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#E62429]" />
              <div>
                <h2 className="text-base font-semibold text-white">
                  {ctrl.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A5A5A5]">
                  {ctrl.detail}
                </p>
              </div>
            </div>
          </CrimsonCard>
        ))}
      </div>
    </div>
  );
}
