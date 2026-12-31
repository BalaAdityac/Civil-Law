# Operations Runbook & Production Provisioning

Primary Vercel deployment project: **`civil-law-firm`** (`https://civil-law-firm.vercel.app`).
*(Consider disconnecting duplicate Vercel projects `civil-law` and `civil-law-eco6` if no longer used.)*

## 1. Environments & Data Residency
- Provision **separate** Supabase projects for `development`, `staging`, and `production` in **Mumbai (`ap-south-1`)**.
- Never load real client data into development or staging.
- Apply SQL migrations via Supabase CLI (`supabase db push`), never manually editing production tables.

## 2. Secrets & Environment Variables (`civil-law-firm`)
- Configure these in **Vercel → `civil-law-firm` → Settings → Environment Variables** (see `.env.example`):
  - `ALLOW_DEMO_MODE=false` in production (set `true` only on temporary preview deployments using synthetic data).
  - `NEXT_PUBLIC_SITE_URL=https://civil-law-firm.vercel.app` (replace if a custom domain is attached).
  - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`.
  - `SESSION_SECRET` (>= 32 random chars), `CRON_SECRET` (>= 16 random bytes).
- Never expose `SUPABASE_SECRET_KEY`, `SESSION_SECRET`, `CRON_SECRET`, or `TURNSTILE_SECRET_KEY` with a `NEXT_PUBLIC_` prefix.

## 3. Cloudflare Turnstile Bot Protection
1. In Cloudflare Dashboard → **Turnstile** → **Add site**:
   - Hostnames: `civil-law-firm.vercel.app` (plus any custom domain; add `localhost` for a separate dev widget).
   - Mode: Managed.
2. Add **all three** env vars together in Vercel (`civil-law-firm`) and redeploy:
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (client site key)
   - `TURNSTILE_SECRET_KEY` (server-only secret key)
   - `REQUIRE_TURNSTILE=true` (enforces fail-closed verification on `/assessment`, `/schedule`, and `/admin/login`)

> **Important:** Because `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is embedded at build time, **trigger a new Vercel deployment** after setting it.

## 4. Authentication, MFA & RBAC
- Public signups and anonymous sign-ins are disabled in `supabase/config.toml`.
- Provision staff accounts in Supabase Auth, enrol TOTP MFA (`aal2`), and insert authoritative roles into `public.firm_users` (`partner`, `associate`, or `clerk`).
- Every Server Action (`app/actions/admin.ts`) and Route Handler (`app/api/admin/export/route.ts`) enforces `requireStaffUser()` in addition to Postgres RLS.

## 5. Private Storage & Malware Scanning
- Storage bucket `matter-documents` is private (`public = false`) with 10 MiB max size and explicit MIME allowlist.
- Serve downloads strictly via short-lived signed URLs after verifying `canAccessMatter`.
- Wire an asynchronous malware scanner (e.g., ClamAV worker / cloud scan hook) reading `public.documents` where `scan_status = 'pending'`. Block downloads until `scan_status = 'clean'`.

## 6. Backups & Restore Verification
- Enable automated daily backups + Point-in-Time Recovery (PITR) on production Supabase.
- Perform a quarterly restore drill into an isolated scratch project and record RTO/RPO metrics.

## 7. Daily Limitation Recalculation & Escalation Jobs
- `vercel.json` triggers `GET /api/cron/recalculate` daily at `02:30 UTC` (`08:00 IST`) with `Authorization: Bearer $CRON_SECRET` (`POST` is also supported for manual/external schedulers).
- Verify job execution logs and wire alerting (Sentry / uptime monitor on `GET /api/health`) for failed runs or submissions.

## 8. Email Authentication (SPF, DKIM, DMARC)
- Configure DNS records for the firm sending domain before enabling Resend/transactional notifications:
  - `SPF`: authorize email provider
  - `DKIM`: selector keys published & verified
  - `DMARC`: start at `p=quarantine`, escalate to `p=reject` after verification

## 9. Security & Rollback
- Run dependency scanning (`pnpm audit --prod`) and CI checks (type check, lint, unit/access/security tests, build) on every PR.
- Commission an independent penetration test before onboarding real client matters.
- Rollback plan: redeploy previous immutable Vercel deployment and revert backward-compatible DB migrations via staged roll-forward SQL.
