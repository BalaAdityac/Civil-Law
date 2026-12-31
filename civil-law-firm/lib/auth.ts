import "server-only";
import crypto from "crypto";
import { cookies } from "next/headers";
import { getSessionSecret, isDemoModeAllowed, isSupabaseConfigured } from "./env";
import { createSupabaseServerClient } from "./supabase/server";
import { createSupabaseAdminClient } from "./supabase/admin";
import { hasPermission, type FirmAction } from "./rbac";
import type { AuthenticatedUser, FirmRole } from "./types";

export const DEMO_SESSION_COOKIE = "cv_staff_session";
const DEMO_SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

interface DemoTokenPayload {
  id: string;
  email: string;
  fullName: string;
  role: FirmRole;
  mfaVerified: boolean;
  exp: number;
}

function signDemoToken(payload: DemoTokenPayload): string {
  const secret = getSessionSecret();
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyDemoToken(token: string): AuthenticatedUser | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expected = crypto
      .createHmac("sha256", getSessionSecret())
      .update(body)
      .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as DemoTokenPayload;
    if (
      typeof payload !== "object" ||
      payload === null ||
      typeof payload.exp !== "number" ||
      !Number.isFinite(payload.exp) ||
      payload.exp < Math.floor(Date.now() / 1000) ||
      typeof payload.id !== "string" ||
      !payload.id ||
      typeof payload.email !== "string" ||
      !payload.email ||
      typeof payload.fullName !== "string" ||
      !payload.fullName ||
      typeof payload.mfaVerified !== "boolean"
    ) {
      return null;
    }
    if (!["partner", "associate", "clerk"].includes(payload.role)) return null;
    return {
      id: payload.id,
      email: payload.email,
      fullName: payload.fullName,
      role: payload.role,
      mfaVerified: payload.mfaVerified,
      isDemo: true,
    };
  } catch {
    return null;
  }
}

export async function createDemoSessionCookie(user: {
  id: string;
  email: string;
  fullName: string;
  role: FirmRole;
}): Promise<void> {
  if (!isDemoModeAllowed()) {
    throw new Error("Demo authentication is disabled in this environment");
  }
  const exp = Math.floor(Date.now() / 1000) + DEMO_SESSION_TTL_SECONDS;
  const token = signDemoToken({
    ...user,
    mfaVerified: true,
    exp,
  });
  const cookieStore = await cookies();
  cookieStore.set(DEMO_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEMO_SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_SESSION_COOKIE);
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      await supabase.auth.signOut();
    } catch {
      // Ignore sign-out errors when cookie is already invalid
    }
  }
}

/**
 * Authoritative server-side session lookup.
 * Always verifies with Supabase Auth (never trusting user_metadata) and checks AAL2 MFA status
 * when configured, or verifies signed HMAC demo cookie strictly when demo mode is allowed.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;

    // Fetch authoritative firm role from firm_users table (never user_metadata)
    const admin = createSupabaseAdminClient();
    const { data: profile } = await admin
      .from("firm_users")
      .select("id, email, full_name, role, is_active, mfa_verified_required")
      .eq("id", user.id)
      .single();

    if (!profile || !profile.is_active) return null;

    const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    const mfaVerified = aalData?.currentLevel === "aal2";
    if (profile.mfa_verified_required && !mfaVerified) {
      return {
        id: profile.id,
        email: profile.email,
        fullName: profile.full_name,
        role: profile.role as FirmRole,
        mfaVerified: false,
      };
    }

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role: profile.role as FirmRole,
      mfaVerified,
    };
  }

  if (isDemoModeAllowed()) {
    const cookieStore = await cookies();
    const token = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
    if (!token) return null;
    return verifyDemoToken(token);
  }

  return null;
}

export async function requireStaffUser(options?: {
  permission?: FirmAction;
  requireMfa?: boolean;
}): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  if ((options?.requireMfa ?? true) && !user.mfaVerified) {
    throw new AuthError("Multi-factor authentication (AAL2) required", 403);
  }
  if (options?.permission && !hasPermission(user.role, options.permission)) {
    throw new AuthError("Insufficient permissions for this action", 403);
  }
  return user;
}

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 401 | 403
  ) {
    super(message);
    this.name = "AuthError";
  }
}
