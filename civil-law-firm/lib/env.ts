import "server-only";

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
  if (configured && configured.length >= 16) return configured;
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_MODE !== "true") {
    throw new Error("SESSION_SECRET must be configured in production");
  }
  return "local-dev-ephemeral-signing-key-do-not-use-in-prod";
}
