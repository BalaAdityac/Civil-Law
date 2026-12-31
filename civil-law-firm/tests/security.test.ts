import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  hashEmailForConsent,
  isSameOriginRequest,
  isSafeInternalPath,
  sanitizeCsvCell,
  verifyBotToken,
} from "@/lib/security";
import {
  bookingActionSchema,
  documentMetaSchema,
  limitationOverrideSchema,
  loginSchema,
  partyDetailsStepSchema,
} from "@/lib/schemas";

const ROOT = path.resolve(process.cwd());

function walkSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkSourceFiles(full));
    else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) results.push(full);
  }
  return results;
}

describe("runtime security controls", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("enforces sliding-window rate limiting and caps active buckets", async () => {
    const key = `test-rl-${Date.now()}`;
    expect((await checkRateLimit(key, 2, 60_000)).allowed).toBe(true);
    expect((await checkRateLimit(key, 2, 60_000)).allowed).toBe(true);
    const blocked = await checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Ensure flooding with distinct keys does not crash or throw
    for (let i = 0; i < 50; i++) {
      expect((await checkRateLimit(`flood-${Date.now()}-${i}`, 1, 60_000)).allowed).toBe(true);
    }
  });

  it("verifies honeypot and Turnstile fallback/fail-closed modes correctly", async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    delete process.env.REQUIRE_TURNSTILE;

    // Bots filling honeypot are blocked
    expect(await verifyBotToken(undefined, undefined, "https://spam.invalid")).toBe(false);

    // Real visitors pass when Turnstile is not yet provisioned
    expect(await verifyBotToken(undefined, undefined, "")).toBe(true);

    // Fails closed if REQUIRE_TURNSTILE=true without secret
    process.env.REQUIRE_TURNSTILE = "true";
    expect(await verifyBotToken(undefined, undefined, "")).toBe(false);

    // Fails closed when TURNSTILE_SECRET_KEY is configured and token is missing
    delete process.env.REQUIRE_TURNSTILE;
    process.env.TURNSTILE_SECRET_KEY = "test-secret";
    expect(await verifyBotToken(undefined, undefined, "")).toBe(false);
  });

  it("validates same-origin headers against CSRF including forwarded host lists", () => {
    const good = new Headers({
      origin: "https://example.com",
      host: "example.com",
    });
    expect(isSameOriginRequest(good)).toBe(true);

    const forwarded = new Headers({
      origin: "https://Example.COM",
      "x-forwarded-host": "example.com, proxy.internal",
    });
    expect(isSameOriginRequest(forwarded)).toBe(true);

    const evil = new Headers({
      origin: "https://attacker.invalid",
      host: "example.com",
    });
    expect(isSameOriginRequest(evil)).toBe(false);

    const malformed = new Headers({
      origin: "not-a-url",
      host: "example.com",
    });
    expect(isSameOriginRequest(malformed)).toBe(false);
  });

  it("neutralizes CSV formula injection payloads", () => {
    expect(sanitizeCsvCell("=CMD|' /C calc'!A0")).toBe(`"'=CMD|' /C calc'!A0"`);
    expect(sanitizeCsvCell("+1+1")).toBe(`"'+1+1"`);
    expect(sanitizeCsvCell("-2+3")).toBe(`"'-2+3"`);
    expect(sanitizeCsvCell("@SUM(A1:A2)")).toBe(`"'@SUM(A1:A2)"`);
    expect(sanitizeCsvCell(`safe "quoted"`)).toBe(`"safe ""quoted"""`);
  });

  it("blocks open redirects including encoded slashes, backslashes, and control chars", () => {
    expect(isSafeInternalPath("/admin")).toBe(true);
    expect(isSafeInternalPath("/schedule?step=2")).toBe(true);
    expect(isSafeInternalPath("//evil.invalid")).toBe(false);
    expect(isSafeInternalPath("https://evil.invalid")).toBe(false);
    expect(isSafeInternalPath("/\\evil.invalid")).toBe(false);
    expect(isSafeInternalPath("/%2fevil.invalid")).toBe(false);
    expect(isSafeInternalPath("/%5cevil.invalid")).toBe(false);
    expect(isSafeInternalPath("/admin\r\nSet-Cookie: a=b")).toBe(false);
    expect(isSafeInternalPath("/path\\evil")).toBe(false);
  });

  it("hashes emails irreversibly for DPDP consent records", () => {
    const h1 = hashEmailForConsent("User@Example.COM ");
    const h2 = hashEmailForConsent("user@example.com");
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[a-f0-9]{64}$/);
    expect(h1).not.toContain("example");
  });

  it("rejects unsafe file uploads, invalid dates/timezones, oversized passwords, and bad reschedules", () => {
    expect(
      documentMetaSchema.safeParse({
        originalFilename: "payload.exe",
        mimeType: "application/x-msdownload",
        sizeBytes: 100,
      }).success
    ).toBe(false);

    expect(
      documentMetaSchema.safeParse({
        originalFilename: "../../etc/passwd.pdf",
        mimeType: "application/pdf",
        sizeBytes: 100,
      }).success
    ).toBe(false);

    expect(
      documentMetaSchema.safeParse({
        originalFilename: "huge.pdf",
        mimeType: "application/pdf",
        sizeBytes: 11 * 1024 * 1024,
      }).success
    ).toBe(false);

    expect(
      partyDetailsStepSchema.safeParse({
        fullName: "A",
        email: "bad-email",
        phone: "123",
        practiceArea: "contractual",
        claimType: "x",
        matterSummary: "short",
      }).success
    ).toBe(false);

    expect(
      partyDetailsStepSchema.safeParse({
        fullName: "Test Party",
        email: "party@example.invalid",
        phone: "+91 9800000000",
        preferredTimezone: "Mars/Olympus_Mons",
        practiceArea: "contractual",
        claimType: "Breach of contract",
        matterSummary: "Valid synthetic summary description text.",
      }).success
    ).toBe(false);

    expect(
      limitationOverrideSchema.safeParse({
        matterId: "m-1",
        overrideDate: "2026-02-31",
        reason: "Valid advocate override rationale text",
      }).success
    ).toBe(false);

    expect(
      loginSchema.safeParse({
        email: "staff@example.invalid",
        password: "a".repeat(129),
      }).success
    ).toBe(false);

    expect(
      bookingActionSchema.safeParse({
        bookingId: "b-1",
        action: "reschedule",
        newSlotStartUtc: "2027-01-04T05:00:00.000Z",
        newSlotEndUtc: "2027-01-04T04:30:00.000Z",
      }).success
    ).toBe(false);
  });
});

describe("static security posture audit", () => {
  const sourceFiles = [
    ...walkSourceFiles(path.join(ROOT, "app")),
    ...walkSourceFiles(path.join(ROOT, "components")),
    ...walkSourceFiles(path.join(ROOT, "lib")),
  ];

  it("has no hardcoded legacy passcodes, eval, dangerouslySetInnerHTML, or client secret keys", () => {
    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(content, `${file} contains legacy passcode`).not.toContain("counsel2026");
      expect(content, `${file} uses dangerouslySetInnerHTML`).not.toContain("dangerouslySetInnerHTML");
      expect(content, `${file} uses innerHTML`).not.toContain("innerHTML");
      expect(content, `${file} uses eval(`).not.toMatch(/\beval\s*\(/);
      expect(content, `${file} uses new Function(`).not.toMatch(/new\s+Function\s*\(/);
      expect(content, `${file} leaks SUPABASE_SECRET_KEY via NEXT_PUBLIC_`).not.toContain(
        "NEXT_PUBLIC_SUPABASE_SECRET_KEY"
      );

      if (content.startsWith('"use client"') || content.startsWith("'use client'")) {
        expect(content, `Client component ${file} references SUPABASE_SECRET_KEY`).not.toContain(
          "SUPABASE_SECRET_KEY"
        );
        expect(content, `Client component ${file} references SESSION_SECRET`).not.toContain(
          "SESSION_SECRET"
        );
      }
    }
  });

  it("enforces auth inside every exported admin Server Action and timingSafeEqual on cron", () => {
    const adminActions = fs.readFileSync(path.join(ROOT, "app/actions/admin.ts"), "utf8");
    const exportedCount = (adminActions.match(/export async function /g) ?? []).length;
    const guardCount = (adminActions.match(/await requireStaffUser\(/g) ?? []).length;
    expect(exportedCount).toBeGreaterThanOrEqual(4);
    expect(guardCount).toBe(exportedCount);

    const cronRoute = fs.readFileSync(path.join(ROOT, "app/api/cron/recalculate/route.ts"), "utf8");
    expect(cronRoute).toContain("timingSafeEqual");
  });

  it("sets strict security headers in next.config.ts", () => {
    const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
    expect(nextConfig).toContain("Content-Security-Policy");
    expect(nextConfig).toContain("Strict-Transport-Security");
    expect(nextConfig).toContain("X-Content-Type-Options");
    expect(nextConfig).toContain("X-Frame-Options");
    expect(nextConfig).toContain("Referrer-Policy");
    expect(nextConfig).toContain("Permissions-Policy");
    expect(nextConfig).toContain("poweredByHeader: false");
  });

  it("enforces forced RLS, no auth.role(), and no user_metadata authorization in SQL migration", () => {
    const sql = fs.readFileSync(
      path.join(ROOT, "supabase/migrations/20261229000100_init_civil_law_schema.sql"),
      "utf8"
    );
    const sqlNoComments = sql.replace(/--.*$/gm, "");
    expect(sqlNoComments).toContain("enable row level security");
    expect(sqlNoComments).toContain("force row level security");
    expect(sqlNoComments).not.toContain("auth.role()");
    expect(sqlNoComments).not.toContain("user_metadata");
    expect(sqlNoComments).toContain("bookings_no_overlap_active");
    expect(sqlNoComments).toContain("prevent_audit_log_mutation");
  });

  it("keeps Turnstile env var names aligned in .env.example", () => {
    const envExample = fs.readFileSync(path.join(ROOT, ".env.example"), "utf8");
    expect(envExample).toContain("NEXT_PUBLIC_TURNSTILE_SITE_KEY=");
    expect(envExample).toContain("TURNSTILE_SECRET_KEY=");
    expect(envExample).toContain("REQUIRE_TURNSTILE=");
    expect(envExample).not.toContain("NEXT_PUBLIC_TURNSTILE_SECRET_KEY");
  });

  it("allows Turnstile script in CSP, disables source maps, and protects privacy form & SQL anon grants", () => {
    const nextConfig = fs.readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
    expect(nextConfig).toMatch(/script-src[^"]*https:\/\/challenges\.cloudflare\.com/);
    expect(nextConfig).toContain("productionBrowserSourceMaps: false");
    expect(nextConfig).toContain("Cross-Origin-Opener-Policy");

    const privacyAction = fs.readFileSync(path.join(ROOT, "app/actions/privacy.ts"), "utf8");
    expect(privacyAction).toContain("verifyBotToken(");
    expect(privacyAction).toContain("isSameOriginRequest(");

    const securityTxt = fs.readFileSync(path.join(ROOT, "public/.well-known/security.txt"), "utf8");
    expect(securityTxt).toContain("Contact:");

    const hardeningSql = fs.readFileSync(
      path.join(ROOT, "supabase/migrations/20261230000100_security_hardening.sql"),
      "utf8"
    );
    expect(hardeningSql).toContain("revoke truncate, update, delete on table public.audit_logs");
    expect(hardeningSql).toContain("revoke all on table public.matters from anon");
  });

  it("keeps cron GET support, no static signing secret, closed intake oracle, and AAL2 SQL hardening", () => {
    const cronRoute = fs.readFileSync(path.join(ROOT, "app/api/cron/recalculate/route.ts"), "utf8");
    expect(cronRoute).toContain("export async function GET(");
    expect(cronRoute).toContain("export async function POST(");

    const envFile = fs.readFileSync(path.join(ROOT, "lib/env.ts"), "utf8");
    expect(envFile).not.toContain("local-dev-ephemeral-signing-key-do-not-use-in-prod");
    expect(envFile).toContain("crypto.randomBytes(32)");

    const intakeAction = fs.readFileSync(path.join(ROOT, "app/actions/intake.ts"), "utf8");
    expect(intakeAction).not.toContain("conflictStatus: result.conflictStatus");

    const healthRoute = fs.readFileSync(path.join(ROOT, "app/api/health/route.ts"), "utf8");
    expect(healthRoute).not.toContain('"demo"');
    expect(healthRoute).not.toContain('"unconfigured"');

    const sitemap = fs.readFileSync(path.join(ROOT, "app/sitemap.ts"), "utf8");
    expect(sitemap).not.toContain('"/schedule"');

    const aal2Sql = fs.readFileSync(
      path.join(ROOT, "supabase/migrations/20261231000100_rls_and_aal2_hardening.sql"),
      "utf8"
    );
    expect(aal2Sql).toContain("revoke all on table public.audit_logs from anon");
    expect(aal2Sql).toContain("'aal2'");
    expect(aal2Sql).toContain("private.safe_uuid");
    expect(aal2Sql).toContain("actor_role = (select private.current_firm_role())");
    expect(aal2Sql).toContain("bookings_slot_duration_30m");
  });
});
