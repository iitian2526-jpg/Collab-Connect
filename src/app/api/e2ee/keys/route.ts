import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/data/store";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { computeKeyFingerprint } from "@/lib/security/e2ee";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const PublicJwkSchema = z.object({
  kty: z.literal("EC"),
  crv: z.literal("P-256"),
  x: z.string().min(10).max(200),
  y: z.string().min(10).max(200),
  ext: z.boolean().optional(),
  key_ops: z.array(z.string()).optional(),
});

const PublishKeySchema = z.object({
  publicKeyJwk: PublicJwkSchema,
});

export async function GET(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const targetUserId = searchParams.get("userId") ?? auth.user.id;

    const store = getStore();
    let record =
      store.e2eePublicKeys.find((k) => k.userId === targetUserId) ?? null;

    if (!record) {
      const admin = createSupabaseAdminClient();
      if (admin) {
        const { data } = await admin
          .from("user_e2ee_keys")
          .select("*")
          .eq("user_id", targetUserId)
          .maybeSingle();
        if (data) {
          record = {
            userId: data.user_id,
            publicKeyJwk: data.public_key_jwk,
            keyFingerprint: data.key_fingerprint,
            updatedAt: data.updated_at,
          };
        }
      }
    }

    return NextResponse.json({ keyRecord: record });
  });
}

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = PublishKeySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid ECDH P-256 public key JWK." },
        { status: 400 }
      );
    }

    const fingerprint = await computeKeyFingerprint(parsed.data.publicKeyJwk);
    const record = {
      userId: auth.user.id,
      publicKeyJwk: parsed.data.publicKeyJwk,
      keyFingerprint: fingerprint,
      updatedAt: new Date().toISOString(),
    };

    const store = getStore();
    const idx = store.e2eePublicKeys.findIndex((k) => k.userId === auth.user.id);
    if (idx >= 0) store.e2eePublicKeys[idx] = record;
    else store.e2eePublicKeys.unshift(record);

    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin.from("user_e2ee_keys").upsert({
        user_id: record.userId,
        public_key_jwk: record.publicKeyJwk,
        key_fingerprint: record.keyFingerprint,
        updated_at: record.updatedAt,
      });
    }

    return NextResponse.json({ keyRecord: record });
  });
}
