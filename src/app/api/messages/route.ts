import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore, nextId } from "@/lib/data/store";
import { persistMessage } from "@/lib/data/repository";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { sanitizePlainText } from "@/lib/security/sanitize";

const SendMessageSchema = z.discriminatedUnion("e2ee", [
  z.object({
    e2ee: z.literal(true),
    collaborationId: z.string().min(1).max(64),
    ciphertext: z.string().min(12).max(16000),
    iv: z.string().min(8).max(64),
    senderKeyFingerprint: z.string().min(4).max(64),
  }),
  z.object({
    e2ee: z.literal(false).optional(),
    collaborationId: z.string().min(1).max(64),
    body: z.string().min(1).max(2000),
  }),
]);

export async function GET(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const collaborationId = searchParams.get("collaborationId") ?? "";
    const store = getStore();

    const collab = store.collaborations.find((c) => c.id === collaborationId);
    if (
      !collab ||
      (collab.brandId !== auth.user.id && collab.creatorId !== auth.user.id)
    ) {
      return NextResponse.json(
        { error: "Unauthorized access to collaboration messages" },
        { status: 403 }
      );
    }

    const messages = store.messages.filter(
      (m) => m.collaborationId === collaborationId
    );
    return NextResponse.json({ messages });
  });
}

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = SendMessageSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Message payload and collaborationId are required" },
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

    const payload = parsed.data;
    const isEncrypted = payload.e2ee === true;
    const bodyText =
      payload.e2ee === true
        ? "[End-to-End Encrypted Message]"
        : sanitizePlainText(payload.body, 2000);

    if (!isEncrypted && !bodyText) {
      return NextResponse.json(
        { error: "Message text cannot be empty" },
        { status: 400 }
      );
    }

    const msg = {
      id: nextId("msg"),
      collaborationId: payload.collaborationId,
      senderId: auth.user.id,
      senderName: auth.user.fullName,
      senderRole: auth.user.role,
      body: bodyText,
      e2ee: isEncrypted,
      ciphertext: payload.e2ee === true ? payload.ciphertext : undefined,
      iv: payload.e2ee === true ? payload.iv : undefined,
      senderKeyFingerprint:
        payload.e2ee === true ? payload.senderKeyFingerprint : undefined,
      createdAt: new Date().toISOString(),
    };
    await persistMessage(msg);

    const recipientId =
      auth.user.id === collab.brandId ? collab.creatorId : collab.brandId;
    store.notifications.unshift({
      id: nextId("notif"),
      userId: recipientId,
      type: "message",
      title: isEncrypted
        ? "New End-to-End Encrypted Message"
        : "New Collaboration Message",
      body: isEncrypted
        ? `${auth.user.fullName} sent an encrypted message.`
        : `${auth.user.fullName}: ${bodyText.slice(0, 80)}`,
      href: "/messages",
      readAt: null,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ message: msg }, { status: 201 });
  });
}
