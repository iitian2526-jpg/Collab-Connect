import { NextRequest, NextResponse } from "next/server";
import { getStore } from "@/lib/data/store";
import { withApiErrorBoundary } from "@/lib/security/api-guard";

export async function GET(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const store = getStore();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") ?? "").toLowerCase().trim().slice(0, 120);
    const location = (searchParams.get("location") ?? "")
      .toLowerCase()
      .trim()
      .slice(0, 80);
    const platform = (searchParams.get("platform") ?? "")
      .toLowerCase()
      .trim()
      .slice(0, 40);
    const language = (searchParams.get("language") ?? "")
      .toLowerCase()
      .trim()
      .slice(0, 40);
    const rawBudget = Number(searchParams.get("maxBudget") ?? "0");
    const maxBudget = Number.isFinite(rawBudget) && rawBudget > 0 ? rawBudget : 0;

    const filtered = store.creators.filter((c) => {
      if (q) {
        const hay =
          `${c.fullName} ${c.headline} ${c.bio} ${c.niche} ${c.categories.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (
        location &&
        !c.location.toLowerCase().includes(location) &&
        !c.audienceLocation.toLowerCase().includes(location)
      ) {
        return false;
      }
      if (
        platform &&
        c.primaryPlatform.toLowerCase() !== platform &&
        !c.platforms.some((p) => p.platform.toLowerCase() === platform)
      ) {
        return false;
      }
      if (
        language &&
        !c.languages.some((l) => l.toLowerCase().includes(language))
      ) {
        return false;
      }
      if (
        maxBudget > 0 &&
        c.startingPrice !== null &&
        c.startingPrice > maxBudget
      ) {
        return false;
      }
      return true;
    });

    return NextResponse.json({ creators: filtered });
  });
}
