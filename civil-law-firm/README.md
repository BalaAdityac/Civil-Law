# Civil Law Platform

Next.js 16 (`16.5.3`) App Router, TypeScript strict, Tailwind CSS v4, Zod, Supabase (`ap-south-1` Mumbai target), Vitest, and Playwright.

> **Important:** Placeholder legal rules, advocate profiles, and compliance notices are explicitly flagged `NEEDS_ADVOCATE_REVIEW` or `NEEDS_COUNSEL_SIGN_OFF`. Do not process real client data until Section 1 sign-offs, Supabase provisioning, MFA, DPDP notices, and independent security testing are complete.

## Architecture Overview

- **Public factual pages (BCI Rule 36 compliant):** `/`, `/practice-areas/[slug]`, `/about`, `/advocates`, `/contact`, `/privacy`, `/terms`
- **Entry disclaimer:** Bar Council of India Rule 36 unprompted-visitor confirmation dialog (`components/compliance/BciDisclaimerModal.tsx`)
- **Case Assessment Portal (`/assessment`, `noindex`):** Multi-step intake with shared Zod schemas, local draft save/restore, parties/aliases/directors/related entities, Limitation Act timeline events, integer-paise damages (`INR * 100`), document metadata staging, itemised DPDP consent, and mandatory no-relationship acknowledgement.
- **Consultation Scheduler (`/schedule`, `noindex`):** Live availability source, UTC storage with IST or visitor timezone display, approved court-holiday exclusion, overlap prevention (DB GiST exclusion constraint in Postgres), and mandatory conflict-clearance hold.
- **Internal Admin Portal (`/admin`, `noindex`):** Server-verified auth with Supabase Auth + TOTP MFA (`aal2`) and role-based access (`partner`, `associate`, `clerk`), search/filter/sort/pagination, matter detail view, manual conflict decisions, partner-only limitation overrides with recorded reasons, append-only audit logs, and CSV export with formula-injection protection.
- **Scheduled jobs & health:** `POST /api/cron/recalculate` (daily `CRON_SECRET`-protected limitation recalculation via `vercel.json`) and `GET /api/health`.
- **Database schema & RLS:** `supabase/migrations/20261229000100_init_civil_law_schema.sql` (forced RLS, non-exposed `private` schema helpers, append-only audit log trigger, GiST double-booking exclusion, private `matter-documents` storage bucket).

## Project Skills Installed (`.agents/skills/`)

Installed locally per `SETUP.md`:
- `vercel-labs/agent-skills` (including `vercel-react-best-practices`, `web-design-guidelines`, etc.)
- `supabase/agent-skills` (`supabase`, `supabase-postgres-best-practices`)
- `anthropics/skills` (`frontend-design`)

See `.agents/mcp_config.json` for project-local MCP configuration template (replace `YOUR_DEV_PROJECT_REF` before connecting Supabase MCP in read-only mode).

## Development & Verification

```bash
pnpm install
cp .env.example .env.local   # Keep ALLOW_DEMO_MODE=true only for local dev with synthetic data
pnpm dev
```

Verify changes:
```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e                # Requires Playwright Chromium installed
```

## Documentation

- [Compliance & Launch Checklist](docs/COMPLIANCE_AND_LAUNCH_CHECKLIST.md)
- [Operations Runbook](docs/OPERATIONS_RUNBOOK.md)
- [AGENTS.md](AGENTS.md)