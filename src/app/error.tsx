"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { CrimsonCard, PrimaryButton } from "@/components/ui/Primitives";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg py-12">
      <CrimsonCard className="space-y-4 p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-[#E62429]" />
        <h1 className="cc-silver-text text-2xl font-bold">
          Something Went Wrong
        </h1>
        <p className="text-xs text-[#A5A5A5]">
          {error.message || "An unexpected error occurred while loading this page."}
        </p>
        <div className="flex justify-center gap-3">
          <PrimaryButton type="button" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Try Again
          </PrimaryButton>
          <Link
            href="/"
            className="rounded-lg border border-[#C8102E]/40 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:border-[#E62429]"
          >
            Go Home
          </Link>
        </div>
      </CrimsonCard>
    </div>
  );
}
