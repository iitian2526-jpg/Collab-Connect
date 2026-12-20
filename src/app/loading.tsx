import React from "react";
import { CrimsonSkeletonGrid } from "@/components/ui/CrimsonSkeleton";
import { ThemeEmblem } from "@/components/ui/ThemeEmblem";

export default function Loading() {
  return (
    <div className="space-y-8 py-4">
      <div className="flex items-center gap-3">
        <ThemeEmblem size={36} className="animate-pulse" />
        <div className="space-y-2">
          <div className="cc-skeleton h-5 w-48 rounded-md" />
          <div className="cc-skeleton h-3 w-72 rounded" />
        </div>
      </div>
      <CrimsonSkeletonGrid count={6} />
    </div>
  );
}
