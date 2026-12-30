# Operations Runbook & Production Provisioning

## 1. Environments & Data Residency
- Provision **separate** Supabase projects for `development`, `staging`, and `production` in **Mumbai (`ap-south-1`)**.
- Never load real client data into development or staging.
- Apply SQL migrations via Supabase CLI (`supabase db push`), never manually editing production tables.

## 2. Secrets & Environment Variables
- Copy `.env.example` to your hosting provider's encrypted env settings.
- Set `ALLOW_DEMO_MODE=false` in production so staff auth fails closed unless Supabase Auth + TOTP MFA is active.
- Never expose `SUPABASE_SECRET_KEY`, `SESSION_SECRET`, `CRON_SECRET`, or `TURNSTILE_SECRET_KEY` with a `NEXT_PUBLIC_` prefix.

## 3. Authentication, MFA & RBAC
- Public signups and anonymous sign-ins are disabled in `supabase/config.toml`.
- Provision staff accounts in Supabase Auth, enrol TOTP MFA (`aal2`), and insert authoritative roles into `public.firm_users` (`partner`, `associate`, or `clerk`).
- Every Server Action (`app/actions/admin.ts`) and Route Handler (`app/api/admin/export/route.ts`) enforces `requireStaffUser()` in addition to Postgres RLS.

## 4. Private Storage & Malware Scanning
- Storage bucket `matter-documents` is private (`public = false`) with 10 MiB max size and explicit MIME allowlist.
- Serve downloads strictly via short-lived signed URLs after verifying `canAccessMatter`.
- Wire an asynchronous malware scanner (e.g., ClamAV worker / cloud scan hook) reading `public.documents` where `scan_status = 'pending'`. Block downloads until `scan_status = 'clean'`.

## 5. Backups & Restore Verification
- Enable automated daily backups + Point-in-Time Recovery (PITR) on production Supabase.
- Perform a quarterly restore drill into an isolated scratch project and record RTO/RPO metrics.

## 6. Daily Limitation Recalculation & Escalation Jobs
- `vercel.json` triggers `POST /api/cron/recalculate` daily at `02:30 UTC` (`08:00 IST`) with `Authorization: Bearer $CRON_SECRET`.
- Verify job execution logs and wire alerting (Sentry / uptime monitor on `GET /api/health`) for failed runs or submissions.

## 7. Email Authentication (SPF, DKIM, DMARC)
- Configure DNS records for the firm sending domain before enabling Resend/transactional notifications:
  - `SPF`: authorize email provider
  - `DKIM`: selector keys published & verified
  - `DMARC`: start at `p=quarantine`, escalate to `p=reject` after verification

## 8. Security & Rollback
- Run dependency scanning (`pnpm audit`) and CI checks (type check, lint, unit/access tests, build) on every PR.
- Commission an independent penetration test before onboarding real client matters.
- Rollback plan: redeploy previous immutable Vercel deployment and revert backward-compatible DB migrations via staged roll-forward SQL.
