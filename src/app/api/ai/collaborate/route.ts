import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runCollaborationAssistant } from "@/lib/ai/services/collaboration-assistant";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";

const CollabReqSchema = z.object({
  collaborationId: z.string().min(1).max(64),
  prompt: z
    .string()
    .max(1000)
    .default("Summarize collaboration status and pending tasks"),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = CollabReqSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid collaboration request" },
        { status: 400 }
      );
    }

    const result = await runCollaborationAssistant(
      auth.user,
      parsed.data.collaborationId,
      parsed.data.prompt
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
