-- Non-PII Reference Seed Data
-- IMPORTANT: Every limitation rule is marked NEEDS_ADVOCATE_REVIEW.
-- An enrolled advocate must verify and approve each rule against the
-- Limitation Act, 1963 and applicable special statutes before relying on computed dates.

insert into public.limitation_rules (
  code, version, practice_area, claim_type, statute_reference,
  period_years, period_days, trigger_description, is_commercial_eligible, review_status
) values
  ('LIM_CONTRACT_GENERAL', 1, 'contractual', 'General breach of contract', 'Limitation Act, 1963 — NEEDS_ADVOCATE_REVIEW', null, null, 'NEEDS_ADVOCATE_REVIEW: Confirm applicable Schedule article and breach/performance date.', true, 'NEEDS_ADVOCATE_REVIEW'),
  ('LIM_PROPERTY_TITLE', 1, 'property', 'Property title / possession dispute', 'Limitation Act, 1963 — NEEDS_ADVOCATE_REVIEW', null, null, 'NEEDS_ADVOCATE_REVIEW: Confirm applicable Schedule article (adverse possession, declaration, specific performance, or injunction).', false, 'NEEDS_ADVOCATE_REVIEW'),
  ('LIM_TORT_COMPENSATION', 1, 'tort', 'Tort / compensation claim', 'Limitation Act, 1963 — NEEDS_ADVOCATE_REVIEW', null, null, 'NEEDS_ADVOCATE_REVIEW: Confirm exact tort classification and applicable statutory period.', false, 'NEEDS_ADVOCATE_REVIEW'),
  ('LIM_CORPORATE_COMMERCIAL', 1, 'corporate', 'Commercial / shareholder dispute', 'Limitation Act, 1963 & Commercial Courts Act, 2015 — NEEDS_ADVOCATE_REVIEW', null, null, 'NEEDS_ADVOCATE_REVIEW: Confirm special statute applicability (e.g., Companies Act, IBC, Arbitration Act) and Section 12A mediation.', true, 'NEEDS_ADVOCATE_REVIEW')
on conflict (code, version) do nothing;
