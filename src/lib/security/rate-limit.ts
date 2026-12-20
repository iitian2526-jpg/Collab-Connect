const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSec: number;
}

/**
 * Distributed-ready rate limiter:
 * Uses Upstash Redis REST API when UPSTASH_REDIS_REST_URL & TOKEN are configured,
 * and falls back to per-isolate memory tracking in local/single-instance mode.
 */
export async function checkApiRateLimit(
  key: string,
  limit = 90,
  windowSec = 60
): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (redisUrl && redisToken) {
    try {
      const incrRes = await fetch(
        `${redisUrl.replace(/\/$/, "")}/incr/${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${redisToken}` },
          signal: AbortSignal.timeout(1500),
        }
      );
      if (incrRes.ok) {
        const data = await incrRes.json();
        const count = Number(data?.result ?? 1);
        if (count === 1) {
          await fetch(
            `${redisUrl.replace(/\/$/, "")}/expire/${encodeURIComponent(key)}/${windowSec}`,
            {
              method: "POST",
              headers: { Authorization: `Bearer ${redisToken}` },
              signal: AbortSignal.timeout(1500),
            }
          ).catch(() => undefined);
        }
        return {
          allowed: count <= limit,
          retryAfterSec: windowSec,
        };
      }
    } catch {
      // Fall through to in-memory limiter on transient Redis error
    }
  }

  const now = Date.now();
  const bucket = memoryBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { allowed: true, retryAfterSec: windowSec };
  }
  if (bucket.count >= limit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSec: windowSec };
}
