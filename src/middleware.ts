import { NextRequest, NextResponse } from "next/server";
import { checkApiRateLimit } from "@/lib/security/rate-limit";
import { isAllowedOrigin } from "@/lib/security/sanitize";

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function getAllowedCorsOrigin(req: NextRequest): string | null {
  const origin = req.headers.get("origin");
  if (!origin) return null;
  const host = req.headers.get("host");
  if (isAllowedOrigin(origin, host)) return origin;

  const extra = (process.env.ALLOWED_CORS_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return extra.includes(origin) ? origin : null;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const host = req.headers.get("host") ?? "";
  const isLocalhost =
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("[::1]");

  // 1. Enforce HTTPS in production behind reverse proxy (never redirect localhost)
  if (
    !isLocalhost &&
    process.env.NODE_ENV === "production" &&
    req.headers.get("x-forwarded-proto") === "http"
  ) {
    const httpsUrl = new URL(req.url);
    httpsUrl.protocol = "https:";
    return NextResponse.redirect(httpsUrl, 308);
  }

  // 2. Strict CORS preflight & cross-origin rejection on /api/*
  const origin = req.headers.get("origin");
  const allowedCorsOrigin = getAllowedCorsOrigin(req);

  if (pathname.startsWith("/api/") && req.method === "OPTIONS") {
    if (!allowedCorsOrigin) {
      return NextResponse.json({ error: "Origin not allowed" }, { status: 403 });
    }
    return new NextResponse(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": allowedCorsOrigin,
        "Access-Control-Allow-Methods": "GET, POST, PATCH, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "Access-Control-Allow-Credentials": "true",
        Vary: "Origin",
      },
    });
  }

  // 3. CSRF / Same-Origin check on API state mutations
  if (pathname.startsWith("/api/") && MUTATION_METHODS.has(req.method)) {
    if (origin && !allowedCorsOrigin) {
      return NextResponse.json(
        { error: "Cross-origin state-changing request blocked (CSRF/CORS protection)." },
        { status: 403 }
      );
    }
  }

  // 4. Distributed-ready IP API flood rate limiting (90 req / min)
  if (pathname.startsWith("/api/")) {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";
    const rate = await checkApiRateLimit(`rl:ip:${ip}`, 90, 60);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many API requests. Please slow down." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        }
      );
    }
  }

  const res = NextResponse.next();

  if (pathname.startsWith("/api/") && allowedCorsOrigin) {
    res.headers.set("Access-Control-Allow-Origin", allowedCorsOrigin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    res.headers.set("Vary", "Origin");
  }

  // 5. Defense-in-depth HTTP Security Headers
  // Browser connect-src restricted to self + Supabase Auth/DB; AI/SMS/Email providers run strictly server-side
  const isProd = process.env.NODE_ENV === "production";
  const scriptSrc = isProd
    ? "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://checkout.razorpay.com";

  const csp = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co https://api.razorpay.com",
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");

  res.headers.set("Content-Security-Policy", csp);
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );
  res.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  res.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  if (!isLocalhost) {
    res.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }
  res.headers.set(
    "X-Request-Id",
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  );

  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
