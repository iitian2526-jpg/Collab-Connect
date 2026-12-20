import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore, nextId } from "@/lib/data/store";
import { persistReport } from "@/lib/data/repository";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { sanitizePlainText } from "@/lib/security/sanitize";

const CreateReportSchema = z.object({
  targetType: z.enum(["creator", "brand", "campaign", "message"]),
  targetId: z.string().min(1).max(64),
  reason: z.string().min(5).max(800),
});

export async function GET() {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const store = getStore();
    const reports =
      auth.user.role === "admin"
        ? store.reports
        : store.reports.filter((r) => r.reporterId === auth.user.id);
    return NextResponse.json({ reports });
  });
}

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = CreateReportSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid report payload" },
        { status: 400 }
      );
    }

    const report = {
      id: nextId("rep"),
      reporterId: auth.user.id,
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      reason: sanitizePlainText(parsed.data.reason, 800),
      status: "open" as const,
      createdAt: new Date().toISOString(),
    };
    await persistReport(report);

    return NextResponse.json({ report }, { status: 201 });
  });
}
