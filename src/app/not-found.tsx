import Link from "next/link";
import { CrimsonCard } from "@/components/ui/Primitives";
import { ThemeEmblem } from "@/components/ui/ThemeEmblem";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-12">
      <CrimsonCard className="space-y-4 p-8 text-center">
        <ThemeEmblem size={48} className="mx-auto" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E62429]">
          404 — Route Not Found
        </p>
        <h1 className="cc-silver-text text-3xl font-bold">
          Page Not Available
        </h1>
        <p className="text-sm text-[#A5A5A5]">
          The creator, campaign, or workspace URL you requested could not be found.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            href="/"
            className="rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E62429]"
          >
            Back to Home
          </Link>
          <Link
            href="/creators"
            className="rounded-lg border border-[#C8102E]/40 bg-[#111111] px-4 py-2 text-xs font-semibold text-white hover:border-[#E62429]"
          >
            Browse Creators
          </Link>
        </div>
      </CrimsonCard>
    </div>
  );
}
