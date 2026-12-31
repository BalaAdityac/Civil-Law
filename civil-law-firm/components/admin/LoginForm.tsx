"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import TurnstileWidget from "@/components/security/TurnstileWidget";
import { signInDemoRole, signInWithPassword } from "@/app/actions/auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { FirmRole } from "@/lib/types";

export default function LoginForm({
  supabaseConfigured,
  demoModeAllowed,
}: {
  supabaseConfigured: boolean;
  demoModeAllowed: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | undefined>(undefined);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const handlePasswordLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    if (turnstileToken) formData.set("turnstileToken", turnstileToken);
    const res = await signInWithPassword(formData);
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? "Authentication failed.");
      setTurnstileResetKey((k) => k + 1);
      return;
    }
    if (res.mfaRequired) {
      setMfaRequired(true);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const code = totpCode.trim();
      if (!/^\d{6}$/.test(code)) {
        setError("Enter a valid 6-digit authenticator code.");
        setLoading(false);
        return;
      }
      const supabase = createSupabaseBrowserClient();
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totpFactor = factors?.totp?.find((f) => f.status === "verified");
      if (!totpFactor) {
        setError("No verified TOTP authenticator factor is enrolled for this account.");
        setLoading(false);
        return;
      }
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
        factorId: totpFactor.id,
      });
      if (chErr || !challenge) {
        setError("Could not start MFA verification.");
        setLoading(false);
        return;
      }
      const { error: vErr } = await supabase.auth.mfa.verify({
        factorId: totpFactor.id,
        challengeId: challenge.id,
        code,
      });
      if (vErr) {
        setError("Invalid authenticator code.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("MFA verification failed.");
      setLoading(false);
    }
  };

  const handleDemoRole = async (role: FirmRole) => {
    setError(null);
    setLoading(true);
    const res = await signInDemoRole(role);
    if (res && !res.ok) {
      setError(res.error ?? "Could not start demo session.");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md border border-hairline bg-surface p-8">
      <div className="flex items-center gap-2 text-xs text-stone">
        <Lock className="h-4 w-4 text-chalk" strokeWidth={1.5} />
        Restricted staff access
      </div>
      <h1 className="mt-3 font-serif text-3xl text-chalk">Sign in</h1>
      <p className="mt-2 text-sm text-stone">
        Role-based access (partner, associate, clerk) is enforced on the server for every query and action.
      </p>

      {error && (
        <div role="alert" className="mt-5 border border-chalk bg-ink px-4 py-3 text-sm text-chalk">
          {error}
        </div>
      )}

      {mfaRequired ? (
        <form onSubmit={handleMfaVerify} className="mt-6 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm text-chalk">Authenticator TOTP code</span>
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={totpCode}
              onChange={(e) => setTotpCode(e.target.value)}
              placeholder="000000"
              required
            />
          </label>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Verifying..." : "Verify MFA code"}
          </Button>
        </form>
      ) : supabaseConfigured ? (
        <form onSubmit={handlePasswordLogin} className="mt-6 space-y-4">
          <div className="hidden" aria-hidden="true">
            <label>
              Website
              <input name="website" type="text" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-sm text-chalk">Staff email</span>
            <Input name="email" type="email" required autoComplete="username" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm text-chalk">Password</span>
            <Input name="password" type="password" required autoComplete="current-password" />
          </label>
          <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileResetKey} />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Signing in..." : "Sign in with MFA"}
          </Button>
        </form>
      ) : demoModeAllowed ? (
        <div className="mt-6 space-y-3">
          <p className="border border-hairline bg-ink px-3.5 py-2.5 text-xs leading-relaxed text-stone">
            Supabase credentials are not configured in this environment. Select a synthetic local demo role to inspect server-enforced RBAC with non-PII fixtures.
          </p>
          {(["partner", "associate", "clerk"] as const).map((role) => (
            <Button
              key={role}
              variant={role === "partner" ? "primary" : "secondary"}
              disabled={loading}
              onClick={() => handleDemoRole(role)}
              className="w-full justify-between"
            >
              <span className="capitalize">Enter as {role}</span>
              <span className="text-xs opacity-75">demo</span>
            </Button>
          ))}
        </div>
      ) : (
        <p className="mt-6 border border-chalk bg-ink p-4 text-sm text-chalk">
          Authentication backend is not configured for production. Provision Supabase Auth with TOTP MFA and set environment variables before enabling staff sign-in.
        </p>
      )}
    </div>
  );
}
