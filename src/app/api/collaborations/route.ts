import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/data/store";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";

const ToggleDeliverableSchema = z.object({
  collaborationId: z.string().min(1).max(64),
  itemId: z.string().min(1).max(64),
});

export async function GET() {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const store = getStore();
    const collaborations = store.collaborations.filter(
      (c) => c.brandId === auth.user.id || c.creatorId === auth.user.id
    );
    return NextResponse.json({ collaborations });
  });
}

export async function PATCH(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = ToggleDeliverableSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid deliverable toggle payload" },
        { status: 400 }
      );
    }

    const store = getStore();
    const collab = store.collaborations.find(
      (c) => c.id === parsed.data.collaborationId
    );
    if (
      !collab ||
      (collab.brandId !== auth.user.id && collab.creatorId !== auth.user.id)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const item = collab.deliverablesChecklist.find(
      (d) => d.id === parsed.data.itemId
    );
    if (item) {
      item.done = !item.done;
    }
    return NextResponse.json({ collaboration: collab });
  });
}
