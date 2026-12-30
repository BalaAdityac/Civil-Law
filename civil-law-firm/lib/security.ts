import crypto from "crypto";

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();
const MAX_BUCKETS = 5000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Sliding-window rate limiter.
 * Uses Upstash Redis REST when configured, otherwise a bounded in-memory map
 * suitable for single-instance dev / preview deployments.
 */
export async function checkRateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000
): Promise<RateLimitResult> {
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (upstashUrl && upstashToken) {
    try {
      const redisKey = `rl:${crypto.createHash("sha256").update(key).digest("hex").slice(0, 24)}`;
      const res = await fetch(`${upstashUrl}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${upstashToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", redisKey],
          ["PEXPIRE", redisKey, windowMs, "NX"],
        ]),
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data[0]?.result ?? 1);
        return {
          allowed: count <= limit,
          remaining: Math.max(0, limit - count),
          retryAfterSeconds: count > limit ? Math.ceil(windowMs / 1000) : 0,
        };
      }
    } catch {
      // Fall through to in-memory limiter if external Redis is unreachable
    }
  }

  const now = Date.now();
  if (rateBuckets.size > MAX_BUCKETS) {
    for (const [k, v] of rateBuckets) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }

  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  existing.count += 1;
  const allowed = existing.count <= limit;
  return {
    allowed,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: allowed ? 0 : Math.ceil((existing.resetAt - now) / 1000),
  };
}

/**
 * Verifies Cloudflare Turnstile token when TURNSTILE_SECRET_KEY is configured.
 * No-ops gracefully when bot protection is not yet provisioned in dev.
 */
export async function verifyBotToken(token?: string, remoteIp?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return process.env.NODE_ENV !== "production" || process.env.ALLOW_DEMO_MODE === "true";
  }
  if (!token) return false;

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (remoteIp) body.set("remoteip", remoteIp);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      cache: "no-store",
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}

export function generateReferenceNumber(prefix: "CV" | "BK" | "GR"): string {
  const year = new Date().getUTCFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${year}-${suffix}`;
}

export function hashEmailForConsent(email: string): string {
  return crypto
    .createHash("sha256")
    .update(email.trim().toLowerCase())
    .digest("hex");
}

/**
 * Ensures error logging never emits client names, emails, summaries, or secrets.
 */
export function safeLogEvent(event: string, context: { code?: string; route?: string; status?: number }) {
  console.info(
    JSON.stringify({
      ts: new Date().toISOString(),
      event,
      code: context.code ?? "ok",
      route: context.route ?? "internal",
      status: context.status ?? 0,
    })
  );
}

export function extractClientKey(headersList: Headers): string {
  const forwarded = headersList.get("x-forwarded-for");
  const ip = forwarded ? forwarded.split(",")[0].trim() : headersList.get("x-real-ip") ?? "local";
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);
}
