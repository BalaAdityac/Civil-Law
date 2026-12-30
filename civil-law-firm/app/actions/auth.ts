"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { clearSessionCookie, createDemoSessionCookie } from "@/lib/auth";
import { isDemoModeAllowed, isSupabaseConfigured } from "@/lib/env";
import { loginSchema } from "@/lib/schemas";
import {
  checkRateLimit,
  extractClientKey,
  hashEmailForConsent,
  isSameOriginRequest,
  safeLogEvent,
  verifyBotToken,
} from "@/lib/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { FirmRole } from "@/lib/types";

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  mfaRequired?: boolean;
}

export async function signInWithPassword(formData: FormData): Promise<AuthActionResult> {
  const hdrs = await headers();
  if (!isSameOriginRequest(hdrs)) {
    safeLogEvent("csrf_origin_rejected", { route: "signInWithPassword", code: "bad_origin", status: 403 });
    return { ok: false, error: "Request origin rejected." };
  }

  const rl = await checkRateLimit(`login:${extractClientKey(hdrs)}`, 8, 60_000);
  if (!rl.allowed) {
    return { ok: false, error: `Too many sign-in attempts. Retry in ${rl.retryAfterSeconds}s.` };
  }

  const botOk = await verifyBotToken(
    String(formData.get("turnstileToken") ?? "") || undefined,
    undefined,
    String(formData.get("website") ?? "")
  );
  if (!botOk) {
    return { ok: false, error: "Verification check failed. Please retry." };
  }

  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { ok: false, error: "Enter a valid staff email and password (min 8 characters)." };
  }

  const emailRl = await checkRateLimit(
    `login-email:${hashEmailForConsent(parsed.data.email).slice(0, 24)}`,
    6,
    15 * 60_000
  );
  if (!emailRl.allowed) {
    return { ok: false, error: `Too many sign-in attempts. Retry in ${emailRl.retryAfterSeconds}s.` };
  }

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error: "Supabase Auth is not configured in this environment. Use the local demo role selector only in development.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    safeLogEvent("auth_login_failed", { route: "signInWithPassword", code: "invalid_credentials", status: 401 });
    return { ok: false, error: "Sign-in failed. Verify your credentials." };
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.currentLevel !== "aal2") {
    return { ok: true, mfaRequired: true };
  }

  redirect("/admin");
}

export async function signInDemoRole(role: FirmRole): Promise<AuthActionResult> {
  const hdrs = await headers();
  if (!isSameOriginRequest(hdrs)) {
    return { ok: false, error: "Request origin rejected." };
  }

  const rl = await checkRateLimit(`demo-login:${extractClientKey(hdrs)}`, 10, 60_000);
  if (!rl.allowed) {
    return { ok: false, error: `Too many attempts. Retry in ${rl.retryAfterSeconds}s.` };
  }

  if (!isDemoModeAllowed()) {
    return { ok: false, error: "Demo authentication is disabled in production." };
  }

  if (!["partner", "associate", "clerk"].includes(role)) {
    return { ok: false, error: "Invalid role." };
  }

  const profileMap: Record<FirmRole, { id: string; email: string; fullName: string }> = {
    partner: {
      id: "demo-partner-1",
      email: "partner-demo@example.invalid",
      fullName: "[Demo Partner]",
    },
    associate: {
      id: "demo-associate-1",
      email: "associate-demo@example.invalid",
      fullName: "[Demo Associate]",
    },
    clerk: {
      id: "demo-clerk-1",
      email: "clerk-demo@example.invalid",
      fullName: "[Demo Clerk]",
    },
  };

  await createDemoSessionCookie({ ...profileMap[role], role });
  safeLogEvent("demo_session_created", { route: "signInDemoRole", code: role, status: 200 });
  redirect("/admin");
}

export async function signOutAction(): Promise<void> {
  await clearSessionCookie();
  redirect("/admin/login");
}
