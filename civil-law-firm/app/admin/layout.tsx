"use client";

import { useState, useEffect } from "react";
import { Lock } from "lucide-react";

const ADMIN_KEY = "vc-admin-session"; // replace with real session/cookie check

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    setAuthorized(sessionStorage.getItem(ADMIN_KEY) === "true");
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Replace with real server-side auth (NextAuth, Clerk, custom JWT, etc.)
    if (passcode === "counsel2026") {
      sessionStorage.setItem(ADMIN_KEY, "true");
      setAuthorized(true);
      setError(false);
    } else {
      setError(true);
    }
  };

  if (authorized === null) return null;

  if (!authorized) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-ink px-6">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-sm rounded-sm border border-hairline bg-surface p-8"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-stone">
            <Lock className="h-4 w-4" strokeWidth={1.5} />
            Restricted Access
          </div>
          <h1 className="mt-4 font-serif text-2xl text-chalk">
            Internal Filings Dashboard
          </h1>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter access code"
            className="input-base mt-6"
            autoFocus
          />
          {error && (
            <p className="mt-2 text-xs text-stone">
              Invalid access code. Try again.
            </p>
          )}
          <button
            type="submit"
            className="mt-6 w-full rounded-sm bg-cta py-3 text-sm font-semibold text-cta-foreground transition-all duration-700 ease-out hover:opacity-90"
          >
            Enter Dashboard
          </button>
        </form>
      </div>
    );
  }

  return <>{children}</>;
}