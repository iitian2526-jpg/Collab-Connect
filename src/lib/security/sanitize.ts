/**
 * Strips raw HTML tags and dangerous control chars from user-submitted plain text.
 */
export function sanitizePlainText(input: string, maxLength = 2000): string {
  return input
    .slice(0, maxLength)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/<[^>]*>?/gm, "")
    .trim();
}

/**
 * Allows only safe http(s) URLs; blocks javascript:, data:, vbscript:, etc.
 */
export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Prevents CSV/spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(raw: string | number | null | undefined): string {
  const str = String(raw ?? "");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Validates same-origin requests on state-changing API routes (CSRF protection).
 */
export function isAllowedOrigin(
  originHeader: string | null,
  hostHeader: string | null
): boolean {
  if (!originHeader) return true; // Non-browser / server-side or same-origin without Origin header
  if (!hostHeader) return false;
  try {
    const parsedOrigin = new URL(originHeader);
    return parsedOrigin.host.toLowerCase() === hostHeader.toLowerCase();
  } catch {
    return false;
  }
}
