-- Additional Database Security Hardening
-- 1. Explicitly revoke TRUNCATE and DELETE on audit_logs from anon/authenticated/public.
-- 2. Revoke all direct table privileges from anon (server-only validated actions insert intake/bookings).
-- 3. Harden storage.objects folder UUID check against non-UUID cast errors.

revoke truncate, update, delete on table public.audit_logs from public, anon, authenticated;
revoke all on table public.clients from anon;
revoke all on table public.matters from anon;
revoke all on table public.parties from anon;
revoke all on table public.conflict_checks from anon;
revoke all on table public.timeline_events from anon;
revoke all on table public.documents from anon;
revoke all on table public.bookings from anon;
revoke all on table public.firm_users from anon;
revoke all on table public.consent_records from anon;
revoke all on table public.grievance_requests from anon;
revoke all on table public.background_jobs from anon;
revoke all on table public.limitation_rules from anon;
revoke all on table public.court_holidays from anon;

-- Replace storage policies with safe UUID regex guard before casting
drop policy if exists matter_docs_select on storage.objects;
create policy matter_docs_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'matter-documents'
    and (select private.is_active_firm_user())
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and (select private.can_access_matter(((storage.foldername(name))[1])::uuid))
  );

drop policy if exists matter_docs_insert on storage.objects;
create policy matter_docs_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'matter-documents'
    and (select private.is_active_firm_user())
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and (select private.can_access_matter(((storage.foldername(name))[1])::uuid))
  );

-- Explicit deny on anon direct storage uploads
drop policy if exists matter_docs_update on storage.objects;
create policy matter_docs_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'matter-documents'
    and (select private.is_partner())
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  )
  with check (
    bucket_id = 'matter-documents'
    and (select private.is_partner())
  );
