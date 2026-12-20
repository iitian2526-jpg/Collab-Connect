import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateCampaignDraft } from "@/lib/ai/services/campaign-assistant";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";

const CampaignReqSchema = z.object({
  idea: z.string().min(5).max(1500),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["brand", "admin"]);
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = CampaignReqSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please describe your campaign idea (at least 5 characters)." },
        { status: 400 }
      );
    }

    const result = await generateCampaignDraft(auth.user, parsed.data.idea);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }
    return NextResponse.json(result);
  });
}
