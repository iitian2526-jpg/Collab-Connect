"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookmarkMinus, MessageSquare, Users } from "lucide-react";
import { CrimsonSkeletonGrid } from "@/components/ui/CrimsonSkeleton";
import {
  CrimsonCard,
  SecondaryButton,
  SilverBadge,
  VerifiedDataBadge,
} from "@/components/ui/Primitives";
import type { CreatorRecord, ShortlistRecord } from "@/types/collabconnect";

export default function ShortlistsPage() {
  const [shortlists, setShortlists] = useState<ShortlistRecord[]>([]);
  const [creators, setCreators] = useState<CreatorRecord[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        fetch("/api/shortlists"),
        fetch("/api/creators"),
      ]);
      const sData = await sRes.json();
      const cData = await cRes.json();
      setShortlists(sData.shortlists ?? []);
      setCreators(cData.creators ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function remove(creatorId: string) {
    await fetch(`/api/shortlists?creatorId=${encodeURIComponent(creatorId)}`, {
      method: "DELETE",
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <SilverBadge className="mb-2">Brand Saved List</SilverBadge>
          <h1 className="cc-silver-text text-3xl font-bold">
            Shortlisted Creators
          </h1>
          <p className="mt-1 text-sm text-[#A5A5A5]">
            Review creators saved from AI Creator Finder or the standard directory.
          </p>
        </div>
        <Link
          href="/ai-finder"
          className="inline-flex items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E62429]"
        >
          <Users className="h-4 w-4" />
          Discover More Creators
        </Link>
      </div>

      {loading ? (
        <CrimsonSkeletonGrid count={3} />
      ) : shortlists.length === 0 ? (
        <CrimsonCard>
          <p className="text-sm text-[#A5A5A5]">
            Your shortlist is empty. Save creators from AI Creator Finder or
            Creator Directory to compare and contact them here.
          </p>
        </CrimsonCard>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {shortlists.map((item) => {
            const creator = creators.find((c) => c.userId === item.creatorId);
            if (!creator) return null;
            return (
              <CrimsonCard key={item.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-white">
                        {creator.fullName}
                      </h2>
                      <p className="text-xs text-[#A5A5A5]">
                        {creator.location} • {creator.primaryPlatform}
                      </p>
                    </div>
                    {creator.engagementVerified && <VerifiedDataBadge />}
                  </div>
                  <p className="mt-2 text-xs text-[#BFC3C7]">{creator.headline}</p>
                  {item.notes && (
                    <p className="mt-2 rounded border border-[#C8102E]/20 bg-[#111111] p-2 text-xs text-[#A5A5A5]">
                      Note: {item.notes}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <SilverBadge>
                      {creator.startingPrice
                        ? `₹${creator.startingPrice.toLocaleString("en-IN")}`
                        : "On request"}
                    </SilverBadge>
                    <SilverBadge>{creator.languages.join(", ")}</SilverBadge>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-[#C8102E]/20 pt-3">
                  <Link
                    href={`/creators/${creator.userId}`}
                    className="rounded-lg bg-[#C8102E] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#E62429]"
                  >
                    Profile
                  </Link>
                  <Link
                    href="/messages"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#BFC3C7]/30 bg-[#111111] px-3 py-1.5 text-xs text-[#BFC3C7] hover:text-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Contact
                  </Link>
                  <SecondaryButton
                    type="button"
                    onClick={() => remove(creator.userId)}
                    className="ml-auto px-2.5 py-1.5 text-xs"
                  >
                    <BookmarkMinus className="h-3.5 w-3.5 text-[#E62429]" />
                    Remove
                  </SecondaryButton>
                </div>
              </CrimsonCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
