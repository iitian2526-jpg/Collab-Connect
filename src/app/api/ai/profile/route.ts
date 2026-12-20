import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  analyzeProfileGaps,
  generateProfileDraft,
} from "@/lib/ai/services/profile-assistant";
import { getStore } from "@/lib/data/store";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";

const ProfileReqSchema = z.object({
  contentFocus: z.string().max(500).default(""),
  skills: z.string().max(500).default(""),
  interests: z.string().max(500).default(""),
  experienceSummary: z.string().max(800).default(""),
  targetBrands: z.string().max(500).optional(),
});

export async function GET() {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const store = getStore();
    const creator =
      store.creators.find((c) => c.userId === auth.user.id) ?? null;
    return NextResponse.json({
      checklist: analyzeProfileGaps(creator),
      creator,
    });
  });
}

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = ProfileReqSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile assistant input" },
        { status: 400 }
      );
    }

    const result = await generateProfileDraft(auth.user, parsed.data);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }
    return NextResponse.json(result);
  });
}
