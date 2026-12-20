import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runCreatorDiscovery } from "@/lib/ai/services/creator-matching";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";

const DiscoverReqSchema = z.object({
  query: z.string().min(2).max(1000),
  refinements: z.array(z.string().max(300)).default([]),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = DiscoverReqSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid search query." },
        { status: 400 }
      );
    }

    const result = await runCreatorDiscovery(
      auth.user,
      parsed.data.query,
      parsed.data.refinements
    );

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          fallbackAvailable: true,
          fallbackMatches: result.fallbackMatches ?? [],
        },
        { status: result.statusCode }
      );
    }

    return NextResponse.json(result.data);
  });
}
