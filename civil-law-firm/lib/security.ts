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
        signal: AbortSignal.timeout(4000),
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
  if (rateBuckets.size >= MAX_BUCKETS) {
    for (const [k, v] of rateBuckets) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
    // Hard cap against active-key flooding within a single window (evict oldest entries)
    while (rateBuckets.size >= MAX_BUCKETS) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey === undefined) break;
      rateBuckets.delete(oldestKey);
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
 * Verifies same-origin requests on Server Actions / Route Handlers to harden CSRF defense.
 * Allows requests without an Origin header (e.g., server-side tests / curl) when host matches or absent.
 */
export function isSameOriginRequest(headersList: Headers): boolean {
  const origin = headersList.get("origin");
  if (!origin) return true;
  const rawHost = headersList.get("x-forwarded-host") ?? headersList.get("host");
  const host = rawHost?.split(",")[0]?.trim().toLowerCase();
  if (!host) return false;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    return originHost === host;
  } catch {
    return false;
  }
}

/**
 * Anti-bot verification:
 * 1. Honeypot field must be empty (bots typically fill hidden fields).
 * 2. When TURNSTILE_SECRET_KEY is configured (or REQUIRE_TURNSTILE === "true"),
 *    strictly verifies the Cloudflare Turnstile token and fails closed on any error.
 * 3. When Turnstile is not yet provisioned, falls back to honeypot + rate limiting
 *    rather than locking out every legitimate visitor with "Verification check failed."
 */
export async function verifyBotToken(
  token?: string,
  remoteIp?: string,
  honeypot?: string
): Promise<boolean> {
  if (honeypot && honeypot.trim().length > 0) {
    safeLogEvent("bot_honeypot_triggered", { code: "blocked", status: 403 });
    return false;
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.REQUIRE_TURNSTILE === "true") {
      safeLogEvent("bot_turnstile_missing_required", { code: "misconfigured", status: 500 });
      return false;
    }
    safeLogEvent("bot_turnstile_not_configured", { code: "fallback_honeypot_rl", status: 200 });
    return true;
  }
  if (!token) return false;

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (remoteIp) body.set("remoteip", remoteIp);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return false;
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}

/**
 * Sanitizes CSV cell values against spreadsheet formula injection (=, +, -, @, TAB, CR).
 */
export function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Checks if a redirect path is strictly a safe relative internal path (prevents open redirects).
 */
export function isSafeInternalPath(path: string | null | undefined): boolean {
  if (!path) return false;
  if (/[\u0000-\u001f\u007f]/.test(path)) return false;
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return false;
  if (path.includes("\\") || path.includes("://") || /^\/%2f|^\/%5c/i.test(path)) return false;
  try {
    const base = "https://internal.invalid";
    const resolved = new URL(path, base);
    return resolved.origin === base;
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
  const vercelIp = headersList.get("x-vercel-forwarded-for")?.split(",")[0].trim();
  const realIp = headersList.get("x-real-ip")?.trim();
  const forwarded = headersList.get("x-forwarded-for")?.split(",")[0].trim();
  const ip = vercelIp || realIp || forwarded || "local";
  return crypto.createHash("sha256").update(ip).digest("hex").slice(0, 16);
}
