import React from "react";

export function CrimsonSkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-xl border border-white/10 bg-[#0F0F12] p-5 ${className}`}
    >
      <div className="flex items-center justify-between">
        <div className="cc-skeleton h-5 w-36 rounded-md" />
        <div className="cc-skeleton h-5 w-20 rounded-full" />
      </div>
      <div className="cc-skeleton mt-3 h-3.5 w-3/4 rounded" />
      <div className="cc-skeleton mt-2 h-3.5 w-full rounded" />
      <div className="cc-skeleton mt-2 h-3.5 w-2/3 rounded" />
      <div className="mt-4 flex gap-2">
        <div className="cc-skeleton h-8 w-24 rounded-lg" />
        <div className="cc-skeleton h-8 w-24 rounded-lg" />
      </div>
    </div>
  );
}

export function CrimsonSkeletonGrid({ count = 3 }: { count?: number }) {
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <CrimsonSkeletonCard key={idx} />
      ))}
    </div>
  );
}
