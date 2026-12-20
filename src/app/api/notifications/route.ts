import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/data/store";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";

const MarkNotificationSchema = z.object({
  id: z.string().max(64).optional(),
});

export async function GET() {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const store = getStore();
    const notifications = store.notifications.filter(
      (n) => n.userId === auth.user.id
    );
    return NextResponse.json({ notifications });
  });
}

export async function PATCH(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => ({}));
    const parsed = MarkNotificationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid notification payload" },
        { status: 400 }
      );
    }

    const store = getStore();
    const now = new Date().toISOString();
    const targetId = parsed.data.id ?? "";

    store.notifications.forEach((n) => {
      if (n.userId === auth.user.id && (!targetId || n.id === targetId)) {
        n.readAt = now;
      }
    });
    return NextResponse.json({ ok: true });
  });
}
