"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Search, Sparkles, Users } from "lucide-react";
import { FilterTabs } from "@/components/motion/FilterTabs";
import { StaggerItem, StaggerSection } from "@/components/motion/MotionSections";
import { ConnectButton } from "@/components/ui/ConnectButton";
import { CrimsonSkeletonGrid } from "@/components/ui/CrimsonSkeleton";
import {
  CrimsonCard,
  PrimaryButton,
  PrimaryMotionLink,
  SilverBadge,
  VerifiedDataBadge,
} from "@/components/ui/Primitives";
import { CreatorRecord } from "@/types/collabconnect";

const PLATFORM_TABS = [
  { value: "", label: "All Platforms" },
  { value: "Instagram", label: "Instagram" },
  { value: "YouTube", label: "YouTube" },
  { value: "LinkedIn", label: "LinkedIn" },
];

export default function CreatorsPage() {
  const [creators, setCreators] = useState<CreatorRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [location, setLocation] = useState("");
  const [platform, setPlatform] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [shortlistedIds, setShortlistedIds] = useState<string[]>([]);

  async function loadCreators(overridePlatform?: string) {
    setLoading(true);
    try {
      const activePlat =
        overridePlatform !== undefined ? overridePlatform : platform;
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (location) params.set("location", location);
      if (activePlat) params.set("platform", activePlat);
      if (maxBudget) params.set("maxBudget", maxBudget);

      const [cRes, sRes] = await Promise.all([
        fetch(`/api/creators?${params.toString()}`),
        fetch("/api/shortlists"),
      ]);
      const cData = await cRes.json();
      const sData = await sRes.json().catch(() => ({}));
      setCreators(cData.creators ?? []);
      setShortlistedIds(
        (sData.shortlists ?? []).map((s: { creatorId: string }) => s.creatorId)
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCreators();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function toggleShortlist(creatorId: string) {
    if (shortlistedIds.includes(creatorId)) {
      await fetch(`/api/shortlists?creatorId=${encodeURIComponent(creatorId)}`, {
        method: "DELETE",
      });
      setShortlistedIds((prev) => prev.filter((id) => id !== creatorId));
    } else {
      await fetch("/api/shortlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creatorId }),
      });
      setShortlistedIds((prev) => [...prev, creatorId]);
    }
  }

  function toggleCompare(id: string) {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.slice(-2).concat(id)
    );
  }

  const compared = creators.filter((c) => compareIds.includes(c.userId));

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <SilverBadge className="mb-2">Standard &amp; Comparison Directory</SilverBadge>
          <h1 className="cc-silver-text text-3xl font-bold">
            Creator Discovery &amp; Comparison
          </h1>
          <p className="mt-1 text-sm text-[#A5A5A5]">
            Search real verified profiles directly or switch to natural-language AI matching.
          </p>
        </div>
        <PrimaryMotionLink href="/ai-finder" className="px-4 py-2.5 text-xs">
          <Sparkles className="h-4 w-4" />
          Open AI Creator Finder
        </PrimaryMotionLink>
      </div>

      {/* Sliding Filter Tabs + Search Bar */}
      <CrimsonCard interactive={false} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#A1A1AA]">
            Filter by Platform
          </span>
          <FilterTabs
            options={PLATFORM_TABS}
            value={platform}
            layoutId="creators-platform-tab"
            onChange={(next) => {
              setPlatform(next);
              loadCreators(next);
            }}
          />
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadCreators();
          }}
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Keyword / niche (e.g. tech, gadgets)"
            className="rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-xs text-white focus:border-[#EF4444] focus:outline-none"
          />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (e.g. Maharashtra, Pune)"
            className="rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-xs text-white focus:border-[#EF4444] focus:outline-none"
          />
          <input
            type="number"
            value={maxBudget}
            onChange={(e) => setMaxBudget(e.target.value)}
            placeholder="Max Budget (₹)"
            className="rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-xs text-white focus:border-[#EF4444] focus:outline-none"
          />
          <PrimaryButton type="submit">
            <Search className="h-3.5 w-3.5" />
            Search Creators
          </PrimaryButton>
        </form>
      </CrimsonCard>

      {/* Side-by-side comparison */}
      {compared.length > 0 && (
        <CrimsonCard>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Users className="h-4 w-4 text-[#E62429]" />
              Side-by-Side Comparison ({compared.length}/3)
            </h2>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs text-[#E62429] hover:underline"
            >
              Clear
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {compared.map((c) => (
              <div
                key={c.userId}
                className="rounded-lg border border-[#C8102E]/30 bg-[#111111] p-3.5 text-xs"
              >
                <p className="text-sm font-bold text-white">{c.fullName}</p>
                <p className="text-[#A5A5A5]">{c.niche}</p>
                <div className="mt-3 space-y-1.5">
                  <p>
                    <span className="text-[#A5A5A5]">Location:</span> {c.location}
                  </p>
                  <p>
                    <span className="text-[#A5A5A5]">Languages:</span>{" "}
                    {c.languages.join(", ")}
                  </p>
                  <p>
                    <span className="text-[#A5A5A5]">Followers:</span>{" "}
                    {c.followerCount.toLocaleString("en-IN")} ({c.primaryPlatform})
                  </p>
                  <p>
                    <span className="text-[#A5A5A5]">Engagement:</span>{" "}
                    {c.engagementRate ? `${c.engagementRate}%` : "N/A"}{" "}
                    {c.engagementVerified ? "(Verified)" : "(Self-reported)"}
                  </p>
                  <p>
                    <span className="text-[#A5A5A5]">Starting Price:</span>{" "}
                    {c.startingPrice
                      ? `₹${c.startingPrice.toLocaleString("en-IN")}`
                      : "N/A"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CrimsonCard>
      )}

      {/* Creator Grid */}
      {loading ? (
        <CrimsonSkeletonGrid count={6} />
      ) : (
        <StaggerSection className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {creators.map((c) => {
            const isShortlisted = shortlistedIds.includes(c.userId);
            const isCompared = compareIds.includes(c.userId);
            return (
              <StaggerItem key={c.userId}>
                <CrimsonCard className="flex h-full flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-lg font-bold text-white">{c.fullName}</h2>
                        <p className="text-xs text-[#A1A1AA]">
                          {c.location} • {c.primaryPlatform}
                        </p>
                      </div>
                      {c.engagementVerified && <VerifiedDataBadge />}
                    </div>
                    <p className="mt-2 text-xs font-medium text-[#D4D4D8]">
                      {c.headline}
                    </p>
                    <p className="mt-2 line-clamp-3 text-xs text-[#A1A1AA]">{c.bio}</p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {c.languages.map((l) => (
                        <SilverBadge key={l}>{l}</SilverBadge>
                      ))}
                      <SilverBadge>
                        {c.startingPrice
                          ? `From ₹${c.startingPrice.toLocaleString("en-IN")}`
                          : "Price on request"}
                      </SilverBadge>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                    <ConnectButton
                      idleLabel="Connect"
                      connectedLabel="Connected ✓"
                      initialConnected={isShortlisted}
                      onToggle={() => toggleShortlist(c.userId)}
                    />
                    <Link
                      href={`/creators/${c.userId}`}
                      className="rounded-lg border border-white/15 bg-[#0A0A0C] px-3 py-2 text-xs font-medium text-white hover:border-[#EF4444]/60"
                    >
                      Profile
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompare(c.userId)}
                      className="ml-auto inline-flex items-center gap-1 text-xs text-[#D4D4D8] hover:text-white"
                    >
                      {isCompared && <Check className="h-3.5 w-3.5 text-[#EF4444]" />}
                      {isCompared ? "Comparing" : "Compare"}
                    </button>
                  </div>
                </CrimsonCard>
              </StaggerItem>
            );
          })}
        </StaggerSection>
      )}
    </div>
  );
}
