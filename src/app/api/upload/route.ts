import { NextRequest, NextResponse } from "next/server";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import {
  ALLOWED_UPLOAD_MIMES,
  MAX_UPLOAD_BYTES,
  validateUploadFile,
} from "@/lib/security/upload";
import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const formData = await req.formData().catch(() => null);
    const file = formData?.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Multipart file field 'file' is required" },
        { status: 400 }
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const validation = validateUploadFile({
      name: file.name,
      type: file.type,
      size: file.size,
      headerBytes: bytes.slice(0, 12),
    });

    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const objectKey = `${auth.user.id}/${Date.now()}-${validation.safeFileName}`;

    if (isSupabaseServerConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { error } = await supabase.storage
          .from("collabconnect-media")
          .upload(objectKey, bytes, {
            contentType: file.type,
            upsert: false,
          });
        if (error) {
          return NextResponse.json(
            { error: "Storage upload failed" },
            { status: 500 }
          );
        }
        const { data } = supabase.storage
          .from("collabconnect-media")
          .getPublicUrl(objectKey);
        return NextResponse.json({
          uploaded: true,
          path: objectKey,
          url: data.publicUrl,
        });
      }
    }

    return NextResponse.json({
      uploaded: true,
      mode: "validated-metadata-only",
      path: objectKey,
      maxBytes: MAX_UPLOAD_BYTES,
      allowedMimes: Array.from(ALLOWED_UPLOAD_MIMES),
    });
  });
}
