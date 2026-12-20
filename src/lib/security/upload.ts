export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_UPLOAD_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

function matchesMagicBytes(mime: string, h: Uint8Array): boolean {
  if (h.length < 4) return false;
  if (mime === "image/jpeg") {
    return h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff;
  }
  if (mime === "image/png") {
    return h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47;
  }
  if (mime === "image/webp") {
    return (
      h.length >= 12 &&
      h[0] === 0x52 &&
      h[1] === 0x49 &&
      h[2] === 0x46 &&
      h[3] === 0x46 &&
      h[8] === 0x57 &&
      h[9] === 0x45 &&
      h[10] === 0x42 &&
      h[11] === 0x50
    );
  }
  if (mime === "application/pdf") {
    return h[0] === 0x25 && h[1] === 0x50 && h[2] === 0x44 && h[3] === 0x46; // %PDF
  }
  return false;
}

export function sanitizeUploadFileName(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() ?? "file";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/\.{2,}/g, ".");
  return cleaned.slice(0, 80) || "upload.bin";
}

export function validateUploadFile(file: {
  name: string;
  type: string;
  size: number;
  headerBytes: Uint8Array;
}): { ok: true; safeFileName: string } | { ok: false; error: string } {
  if (!ALLOWED_UPLOAD_MIMES.has(file.type)) {
    return {
      ok: false,
      error: "Unsupported file type. Allowed: JPEG, PNG, WEBP, PDF.",
    };
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      error: "File must be between 1 byte and 5 MB.",
    };
  }
  if (file.name.includes("..") || file.name.includes("\0")) {
    return { ok: false, error: "Invalid file name (path traversal rejected)." };
  }
  if (!matchesMagicBytes(file.type, file.headerBytes)) {
    return {
      ok: false,
      error: "File signature does not match declared MIME type.",
    };
  }
  return {
    ok: true,
    safeFileName: sanitizeUploadFileName(file.name),
  };
}
