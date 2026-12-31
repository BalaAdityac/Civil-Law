import "server-only";
import crypto from "crypto";

declare global {
  var __civilLawEphemeralSecret: string | undefined;
  var __civilLawDemoSecretWarned: boolean | undefined;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY
  );
}

/**
 * Demo mode is ONLY allowed when explicitly opted in via ALLOW_DEMO_MODE="true",
 * OR during non-production local development when Supabase is not configured.
 * In production without ALLOW_DEMO_MODE="true" and without Supabase, auth fails closed.
 */
export function isDemoModeAllowed(): boolean {
  if (isSupabaseConfigured()) return false;
  if (process.env.ALLOW_DEMO_MODE === "true") return true;
  return process.env.NODE_ENV !== "production";
}

export function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET;
  if (configured && configured.length >= 32) return configured;
  if (configured && configured.length >= 16 && process.env.NODE_ENV !== "production") {
    return configured;
  }
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_MODE !== "true") {
    throw new Error("SESSION_SECRET (>= 32 chars) must be configured in production");
  }
  if (configured && configured.length >= 16) return configured;
  if (process.env.NODE_ENV === "production" && !globalThis.__civilLawDemoSecretWarned) {
    globalThis.__civilLawDemoSecretWarned = true;
    console.warn(
      JSON.stringify({
        ts: new Date().toISOString(),
        event: "demo_session_secret_ephemeral",
        code: "configure_session_secret",
      })
    );
  }
  if (!globalThis.__civilLawEphemeralSecret) {
    globalThis.__civilLawEphemeralSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalThis.__civilLawEphemeralSecret;
}
