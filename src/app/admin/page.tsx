"use client";

import React, { useEffect, useState } from "react";
import { Activity, DollarSign, Save, Shield, Sliders } from "lucide-react";
import {
  CrimsonCard,
  PrimaryButton,
  SilverBadge,
} from "@/components/ui/Primitives";
import type {
  AIAuditLog,
  AIRecommendationFeedback,
  AISettings,
  AIUsageLog,
} from "@/types/collabconnect";

interface AdminPayload {
  settings: AISettings;
  integrations?: {
    supabaseConfigured: boolean;
    activeAIProvider: string;
    geminiKeyConfigured: boolean;
    openaiKeyConfigured: boolean;
  };
  metrics: {
    countsBySignal: Record<string, number>;
    helpfulCount: number;
    inaccurateCount: number;
    satisfactionRate: number;
    totalUsageRequests: number;
    totalEstimatedCostUsd: number;
    fallbackCount: number;
  };
  usageLogs: AIUsageLog[];
  auditLogs: AIAuditLog[];
  feedback: AIRecommendationFeedback[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  async function load() {
    setError(null);
    const res = await fetch("/api/admin/ai");
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setError(
        err.error ??
          "Switch to the Admin persona in the top navigation bar to access AI controls."
      );
      return;
    }
    setData(await res.json());
  }

  useEffect(() => {
    load();
  }, []);

  async function saveSettings() {
    if (!data) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/admin/ai", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data.settings),
      });
      if (res.ok) {
        setSavedMsg("AI governance settings updated and logged.");
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  if (error) {
    return (
      <CrimsonCard className="p-6">
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-[#E62429]" />
          <div>
            <h1 className="text-lg font-bold text-white">Admin Access Required</h1>
            <p className="text-sm text-[#A5A5A5]">{error}</p>
          </div>
        </div>
      </CrimsonCard>
    );
  }

  if (!data) {
    return <p className="text-sm text-[#A5A5A5]">Loading Admin AI Control Center...</p>;
  }

  const { settings, integrations, metrics, usageLogs, auditLogs, feedback } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <SilverBadge className="mb-2">AI Governance &amp; Telemetry</SilverBadge>
          <h1 className="cc-silver-text text-3xl font-bold">
            Admin AI Control Center
          </h1>
          <p className="mt-1 text-sm text-[#A5A5A5]">
            Manage AI feature flags, matching weights, usage limits, costs, and
            recommendation quality. Admin controls never bypass user privacy or RLS.
          </p>
          {integrations && (
            <div className="mt-2 flex flex-wrap gap-2">
              <SilverBadge>
                AI Engine: {integrations.activeAIProvider}
              </SilverBadge>
              <SilverBadge>
                Supabase:{" "}
                {integrations.supabaseConfigured ? "Connected" : "Local Demo Store"}
              </SilverBadge>
            </div>
          )}
        </div>
        <PrimaryButton type="button" onClick={saveSettings} disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Configuration"}
        </PrimaryButton>
      </div>

      {savedMsg && <p className="text-xs font-semibold text-[#BFC3C7]">{savedMsg}</p>}

      {/* Telemetry Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <CrimsonCard>
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A5A5A5]">AI Request Volume</span>
            <Activity className="h-4 w-4 text-[#E62429]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {metrics.totalUsageRequests}
          </p>
          <p className="text-[11px] text-[#A5A5A5]">
            Fallbacks: {metrics.fallbackCount}
          </p>
        </CrimsonCard>

        <CrimsonCard>
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A5A5A5]">Estimated AI Cost</span>
            <DollarSign className="h-4 w-4 text-[#BFC3C7]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            ${metrics.totalEstimatedCostUsd.toFixed(4)}
          </p>
          <p className="text-[11px] text-[#A5A5A5]">USD cumulative session</p>
        </CrimsonCard>

        <CrimsonCard>
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A5A5A5]">Recommendation Satisfaction</span>
            <Sliders className="h-4 w-4 text-[#E62429]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {metrics.satisfactionRate}%
          </p>
          <p className="text-[11px] text-[#A5A5A5]">
            {metrics.helpfulCount} helpful / {metrics.inaccurateCount} inaccurate
          </p>
        </CrimsonCard>

        <CrimsonCard>
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#A5A5A5]">Funnel Outcomes</span>
            <Shield className="h-4 w-4 text-[#BFC3C7]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {metrics.countsBySignal.accepted ?? 0} Accepted
          </p>
          <p className="text-[11px] text-[#A5A5A5]">
            {metrics.countsBySignal.completed ?? 0} Completed •{" "}
            {metrics.countsBySignal.shortlist ?? 0} Shortlists
          </p>
        </CrimsonCard>
      </div>

      {/* Controls Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <CrimsonCard className="space-y-4">
          <h2 className="text-lg font-semibold text-white">
            Feature Availability &amp; Quotas
          </h2>

          <label className="flex items-center justify-between rounded-lg border border-[#C8102E]/25 bg-[#111111] p-3 text-sm">
            <span className="font-semibold text-white">Master AI Switch</span>
            <input
              type="checkbox"
              checked={settings.aiEnabled}
              onChange={(e) =>
                setData({
                  ...data,
                  settings: { ...settings, aiEnabled: e.target.checked },
                })
              }
              className="accent-[#E62429]"
            />
          </label>

          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(settings.featureFlags).map(([key, enabled]) => (
              <label
                key={key}
                className="flex items-center justify-between rounded-lg border border-[#C8102E]/20 bg-[#111111] px-3 py-2 text-xs text-[#BFC3C7]"
              >
                <span>{key}</span>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: {
                        ...settings,
                        featureFlags: {
                          ...settings.featureFlags,
                          [key]: e.target.checked,
                        },
                      },
                    })
                  }
                  className="accent-[#E62429]"
                />
              </label>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-[#BFC3C7]">
                Free Tier Daily Limit
              </label>
              <input
                type="number"
                value={settings.freeDailyLimit}
                onChange={(e) =>
                  setData({
                    ...data,
                    settings: {
                      ...settings,
                      freeDailyLimit: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#BFC3C7]">
                Premium Tier Daily Limit
              </label>
              <input
                type="number"
                value={settings.premiumDailyLimit}
                onChange={(e) =>
                  setData({
                    ...data,
                    settings: {
                      ...settings,
                      premiumDailyLimit: Number(e.target.value),
                    },
                  })
                }
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#111111] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>
        </CrimsonCard>

        {/* Configurable Matching Weights */}
        <CrimsonCard className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            Configurable AI Matching Weights
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(settings.matchingWeights).map(([key, val]) => (
              <div
                key={key}
                className="rounded-lg border border-[#C8102E]/20 bg-[#111111] p-3 text-xs"
              >
                <div className="flex justify-between">
                  <span className="capitalize text-[#BFC3C7]">{key}</span>
                  <span className="font-bold text-[#E62429]">{val}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={val}
                  onChange={(e) =>
                    setData({
                      ...data,
                      settings: {
                        ...settings,
                        matchingWeights: {
                          ...settings.matchingWeights,
                          [key]: Number(e.target.value),
                        },
                      },
                    })
                  }
                  className="mt-2 w-full accent-[#C8102E]"
                />
              </div>
            ))}
          </div>
        </CrimsonCard>
      </div>

      {/* Audit Logs & Feedback */}
      <div className="grid gap-6 lg:grid-cols-2">
        <CrimsonCard>
          <h2 className="mb-3 text-base font-semibold text-white">
            Recent AI Usage &amp; Audit Logs
          </h2>
          <div className="max-h-60 space-y-2 overflow-y-auto text-xs">
            {auditLogs.map((a) => (
              <div
                key={a.id}
                className="flex justify-between rounded border border-[#C8102E]/15 bg-[#111111] px-3 py-2"
              >
                <span className="font-medium text-white">{a.action}</span>
                <span className="text-[#A5A5A5]">{a.targetType}</span>
              </div>
            ))}
            {usageLogs.slice(0, 8).map((u) => (
              <div
                key={u.id}
                className="flex justify-between rounded border border-[#C8102E]/15 bg-[#111111] px-3 py-2"
              >
                <span className="text-[#BFC3C7]">
                  {u.feature} ({u.provider})
                </span>
                <span className="text-[#A5A5A5]">
                  {u.status} • {u.latencyMs}ms
                </span>
              </div>
            ))}
          </div>
        </CrimsonCard>

        <CrimsonCard>
          <h2 className="mb-3 text-base font-semibold text-white">
            Recommendation Quality Feedback
          </h2>
          <div className="max-h-60 space-y-2 overflow-y-auto text-xs">
            {feedback.map((f) => (
              <div
                key={f.id}
                className="rounded border border-[#C8102E]/20 bg-[#111111] p-3"
              >
                <div className="flex justify-between">
                  <span className="font-semibold text-white">
                    {f.contextType} ({f.targetId})
                  </span>
                  <span
                    className={
                      f.rating === "helpful" ? "text-[#BFC3C7]" : "text-[#E62429]"
                    }
                  >
                    {f.rating}
                  </span>
                </div>
                <p className="mt-1 text-[#A5A5A5]">{f.reason || "No comment"}</p>
              </div>
            ))}
          </div>
        </CrimsonCard>
      </div>
    </div>
  );
}
