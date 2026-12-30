# Compliance & Pre-Launch Sign-Off Checklist

All items marked `NEEDS_COUNSEL_SIGN_OFF` or `NEEDS_ADVOCATE_REVIEW` require human sign-off before processing real client data.

## 1. Bar Council of India (Rule 36) & July 2026 Social Media Circular
- [ ] Counsel review of `/`, `/practice-areas/*`, `/about`, `/advocates`, `/contact`, `/assessment`, `/schedule`.
- [ ] Replace placeholder advocate roster in `lib/config.ts` with verified Bar Council enrolment numbers and qualifications.
- [ ] Verify no testimonials, win rates, awards, rankings, or superlatives exist in any copy or metadata.
- [ ] Confirm entry disclaimer wording (`components/compliance/BciDisclaimerModal.tsx`).
- [ ] Review BCI July 2026 social media circular before adding any social links.
- [ ] Assign named owners for:
  - Intake triage
  - Conflict clearance
  - Limitation dates

## 2. Legal Logic Sign-Off (Limitation Act, 1963 & Commercial Courts Act, 2015)
- [ ] Approve versioned rules in `public.limitation_rules` (currently seeded as `NEEDS_ADVOCATE_REVIEW` with `null` periods so the engine never invents deadlines).
- [ ] Load verified court holiday gazette calendars into `public.court_holidays` with `review_status = 'APPROVED'`.
- [ ] Confirm Commercial Courts Act s. 12A pre-institution mediation workflows and exemption criteria.

## 3. DPDP Act, 2023 & Rules Readiness (Main obligations: 13 May 2027)
- [ ] Finalize itemised Privacy Notice, Terms of Use, Legal Disclaimer, and Cookie Notice (`/privacy`, `/terms`).
- [ ] Designate and publish Grievance Officer email (`NEXT_PUBLIC_GRIEVANCE_OFFICER_EMAIL`).
- [ ] Document retention schedule preserving litigation/statutory legal holds (`matters.legal_hold`, `clients.legal_hold`).
- [ ] Maintain written breach response and notification procedure (DPDP Board & affected Data Principals).
- [ ] Execute Data Processing Agreements (DPAs) with every processor: hosting, Supabase (`ap-south-1`), email/SMS, Turnstile/rate limiting.
