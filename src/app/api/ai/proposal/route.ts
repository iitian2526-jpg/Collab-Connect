import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateProposalDraft } from "@/lib/ai/services/proposal-assistant";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";

const ProposalReqSchema = z.object({
  campaignId: z.string().min(1).max(64),
  creatorNotes: z.string().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["creator"]);
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = ProposalReqSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid proposal request" },
        { status: 400 }
      );
    }

    const result = await generateProposalDraft(
      auth.user,
      parsed.data.campaignId,
      parsed.data.creatorNotes ?? ""
    );
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }
    return NextResponse.json(result);
  });
}
