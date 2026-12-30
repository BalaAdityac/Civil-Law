-- Civil Law Platform: Initial Schema, Constraints, Indexes, and RLS
-- Target region: ap-south-1 (Mumbai, India)
-- NOTE: All limitation periods and court holidays are seeded as NEEDS_ADVOCATE_REVIEW.
--       Do not treat seeded placeholder rows as legal advice.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
create extension if not exists btree_gist;

-- Non-exposed schema for internal authorization helpers
create schema if not exists private;
revoke all on schema private from public, anon;

-- ---------------------------------------------------------------------------
-- 1. Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.firm_role as enum ('partner', 'associate', 'clerk');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.practice_area as enum ('contractual', 'property', 'tort', 'corporate');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.matter_status as enum (
    'intake',
    'conflict_review',
    'under_review',
    'assigned',
    'mediation_pending',
    'filed',
    'closed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.filing_priority as enum ('manual_review', 'critical', 'elevated', 'standard');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.conflict_status as enum ('pending', 'potential_match', 'cleared', 'blocked');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.party_role as enum ('client', 'opposing', 'director', 'related_entity', 'alias');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.timeline_event_type as enum (
    'cause_of_action',
    'discovery',
    'written_acknowledgment',
    'part_payment',
    'notice_sent',
    'next_hearing',
    'court_closure',
    'disability',
    'fraud_or_mistake',
    'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum (
    'pending_conflict',
    'confirmed',
    'rescheduled',
    'cancelled',
    'completed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.review_status as enum ('NEEDS_ADVOCATE_REVIEW', 'APPROVED', 'DEPRECATED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.scan_status as enum ('pending', 'clean', 'quarantined', 'error');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.consent_purpose as enum (
    'intake_processing',
    'conflict_screening',
    'consultation_scheduling',
    'document_storage'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.grievance_type as enum ('access', 'correction', 'erasure', 'grievance');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------

-- Firm staff profile linked to auth.users (never store roles in user_metadata)
create table if not exists public.firm_users (
  id uuid primary key references auth.users (id) on delete restrict,
  full_name text not null check (char_length(full_name) between 2 and 160),
  email text not null unique,
  role public.firm_role not null,
  enrolment_number text,
  qualifications text,
  is_active boolean not null default true,
  mfa_verified_required boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 160),
  organization text check (organization is null or char_length(organization) <= 200),
  email text not null check (position('@' in email) > 1),
  phone text not null check (char_length(phone) between 7 and 32),
  preferred_timezone text not null default 'Asia/Kolkata',
  legal_hold boolean not null default false,
  retention_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.limitation_rules (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  version integer not null check (version >= 1),
  practice_area public.practice_area not null,
  claim_type text not null,
  statute_reference text not null,
  period_years integer check (period_years is null or (period_years >= 0 and period_years <= 30)),
  period_days integer check (period_days is null or (period_days >= 0 and period_days <= 10950)),
  trigger_description text not null,
  is_commercial_eligible boolean not null default false,
  review_status public.review_status not null default 'NEEDS_ADVOCATE_REVIEW',
  approved_by uuid references public.firm_users (id) on delete restrict,
  approved_at timestamptz,
  effective_from date,
  effective_to date,
  created_at timestamptz not null default now(),
  unique (code, version)
);

create table if not exists public.court_holidays (
  id uuid primary key default gen_random_uuid(),
  court_name text not null,
  holiday_date date not null,
  label text not null,
  review_status public.review_status not null default 'NEEDS_ADVOCATE_REVIEW',
  approved_by uuid references public.firm_users (id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (court_name, holiday_date)
);

create table if not exists public.matters (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  client_id uuid not null references public.clients (id) on delete restrict,
  practice_area public.practice_area not null,
  claim_type text not null,
  matter_summary text not null check (char_length(matter_summary) between 10 and 4000),
  -- Money stored strictly as integer paise (INR * 100) to avoid floating-point errors
  principal_paise bigint not null default 0 check (principal_paise >= 0),
  interest_paise bigint not null default 0 check (interest_paise >= 0),
  consequential_loss_paise bigint not null default 0 check (consequential_loss_paise >= 0),
  costs_paise bigint not null default 0 check (costs_paise >= 0),
  -- Jurisdiction fields
  pecuniary_jurisdiction_note text,
  territorial_jurisdiction_note text,
  commercial_suit_s12a_required boolean,
  urgent_interim_relief_sought boolean not null default false,
  mediation_status text check (mediation_status is null or mediation_status in ('not_applicable', 'required_pending', 'in_progress', 'non_starter', 'settled', 'exempt_urgent_relief')),
  -- Limitation engine output
  limitation_rule_id uuid references public.limitation_rules (id) on delete restrict,
  computed_limitation_date date,
  limitation_basis text,
  limitation_override_date date,
  limitation_override_reason text,
  limitation_override_by uuid references public.firm_users (id) on delete restrict,
  limitation_override_at timestamptz,
  priority public.filing_priority not null default 'manual_review',
  priority_driver text not null default 'missing_or_uncertain_dates',
  needs_manual_review boolean not null default true,
  -- Workflow
  status public.matter_status not null default 'intake',
  assigned_to uuid references public.firm_users (id) on delete set null,
  internal_notes text,
  conflict_status public.conflict_status not null default 'pending',
  legal_hold boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint override_requires_reason check (
    limitation_override_date is null or (
      limitation_override_reason is not null
      and char_length(trim(limitation_override_reason)) >= 10
      and limitation_override_by is not null
    )
  )
);

create table if not exists public.parties (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters (id) on delete cascade,
  role public.party_role not null,
  full_name text not null check (char_length(full_name) between 1 and 200),
  normalized_name text not null,
  organization text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.conflict_checks (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters (id) on delete cascade,
  status public.conflict_status not null default 'pending',
  risk_score text not null check (risk_score in ('low', 'medium', 'high')),
  matched_party_ids uuid[] not null default '{}',
  match_summary jsonb not null default '[]'::jsonb,
  manual_decision_by uuid references public.firm_users (id) on delete restrict,
  manual_decision_notes text,
  manual_decision_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.timeline_events (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters (id) on delete cascade,
  event_type public.timeline_event_type not null,
  event_date date,
  is_date_uncertain boolean not null default false,
  description text not null check (char_length(description) between 2 and 1000),
  created_by uuid references public.firm_users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null references public.matters (id) on delete cascade,
  storage_path text not null unique,
  original_filename text not null check (char_length(original_filename) between 1 and 255),
  mime_type text not null check (mime_type in (
    'application/pdf',
    'image/png',
    'image/jpeg',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  )),
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 10485760),
  sha256_checksum text,
  scan_status public.scan_status not null default 'pending',
  uploaded_by uuid references public.firm_users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  matter_id uuid references public.matters (id) on delete set null,
  advocate_id uuid references public.firm_users (id) on delete restrict,
  client_email text not null check (position('@' in client_email) > 1),
  client_name text not null check (char_length(client_name) between 2 and 160),
  client_timezone text not null default 'Asia/Kolkata',
  slot_start_utc timestamptz not null,
  slot_end_utc timestamptz not null,
  status public.booking_status not null default 'pending_conflict',
  conflict_cleared boolean not null default false,
  reschedule_count integer not null default 0,
  cancellation_reason text,
  calendar_event_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (slot_end_utc > slot_start_utc)
);

-- DB-level double-booking prevention using exclusion constraint on active bookings
do $$ begin
  if not exists (
    select 1 from pg_constraint where conname = 'bookings_no_overlap_active'
  ) then
    alter table public.bookings
      add constraint bookings_no_overlap_active
      exclude using gist (
        coalesce(advocate_id, '00000000-0000-0000-0000-000000000000'::uuid) with =,
        tstzrange(slot_start_utc, slot_end_utc, '[)') with &&
      )
      where (status in ('pending_conflict', 'confirmed', 'rescheduled'));
  end if;
end $$;

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.firm_users (id) on delete restrict,
  actor_role public.firm_role,
  action text not null check (action in ('view', 'create', 'update', 'export', 'override', 'conflict_decision', 'login', 'consent_change', 'grievance_action')),
  resource_type text not null,
  resource_id text not null,
  -- Never store raw client PII or document bodies in audit metadata
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients (id) on delete set null,
  subject_email_hash text not null,
  purpose public.consent_purpose not null,
  notice_version text not null,
  granted boolean not null,
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.grievance_requests (
  id uuid primary key default gen_random_uuid(),
  reference_number text not null unique,
  request_type public.grievance_type not null,
  requester_email text not null,
  details text not null check (char_length(details) between 10 and 2000),
  status text not null default 'open' check (status in ('open', 'in_review', 'fulfilled', 'rejected_legal_hold')),
  assigned_to uuid references public.firm_users (id) on delete set null,
  resolution_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.background_jobs (
  id uuid primary key default gen_random_uuid(),
  job_type text not null check (job_type in ('daily_limitation_recalc', 'escalation_alert', 'booking_reminder', 'intake_notification', 'malware_scan')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'failed')),
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  run_after timestamptz not null default now(),
  last_error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. Indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_matters_status_priority on public.matters (status, priority, computed_limitation_date);
create index if not exists idx_matters_assigned_to on public.matters (assigned_to) where assigned_to is not null;
create index if not exists idx_matters_client_id on public.matters (client_id);
create index if not exists idx_parties_matter_id on public.parties (matter_id);
create index if not exists idx_parties_normalized_name_trgm on public.parties using gin (normalized_name gin_trgm_ops);
create index if not exists idx_conflict_checks_matter_id on public.conflict_checks (matter_id);
create index if not exists idx_timeline_events_matter_id on public.timeline_events (matter_id, event_date);
create index if not exists idx_documents_matter_id on public.documents (matter_id);
create index if not exists idx_bookings_slot_start on public.bookings (slot_start_utc, status);
create index if not exists idx_audit_logs_resource on public.audit_logs (resource_type, resource_id, created_at desc);
create index if not exists idx_background_jobs_pending on public.background_jobs (run_after) where status = 'pending';

-- ---------------------------------------------------------------------------
-- 4. Append-only Audit Log Trigger & Updated-At Trigger
-- ---------------------------------------------------------------------------
create or replace function private.prevent_audit_log_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_logs is append-only: % is prohibited', tg_op;
end;
$$;

drop trigger if exists trg_audit_logs_no_update on public.audit_logs;
create trigger trg_audit_logs_no_update
  before update or delete on public.audit_logs
  for each row execute function private.prevent_audit_log_mutation();

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array['firm_users', 'clients', 'matters', 'bookings', 'grievance_requests', 'background_jobs']
  loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', t, t);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function private.set_updated_at()', t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Authorization Helper Functions (in non-exposed private schema)
-- ---------------------------------------------------------------------------
create or replace function private.current_firm_role()
returns public.firm_role
language sql
stable
security definer
set search_path = ''
as $$
  select fu.role
  from public.firm_users fu
  where fu.id = (select auth.uid())
    and fu.is_active = true
  limit 1;
$$;

create or replace function private.is_active_firm_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.firm_users fu
    where fu.id = (select auth.uid())
      and fu.is_active = true
  );
$$;

create or replace function private.is_partner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.current_firm_role()) = 'partner'::public.firm_role;
$$;

create or replace function private.can_access_matter(p_matter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.matters m
    join public.firm_users fu on fu.id = (select auth.uid()) and fu.is_active = true
    where m.id = p_matter_id
      and (
        fu.role = 'partner'::public.firm_role
        or (fu.role = 'associate'::public.firm_role and (m.assigned_to = fu.id or m.status in ('intake', 'conflict_review')))
        or (fu.role = 'clerk'::public.firm_role and m.status in ('intake', 'conflict_review', 'under_review'))
      )
  );
$$;

revoke execute on function private.current_firm_role() from public, anon;
revoke execute on function private.is_active_firm_user() from public, anon;
revoke execute on function private.is_partner() from public, anon;
revoke execute on function private.can_access_matter(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.current_firm_role() to authenticated;
grant execute on function private.is_active_firm_user() to authenticated;
grant execute on function private.is_partner() to authenticated;
grant execute on function private.can_access_matter(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Row-Level Security (enabled & forced on every exposed table)
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'firm_users', 'clients', 'limitation_rules', 'court_holidays',
    'matters', 'parties', 'conflict_checks', 'timeline_events',
    'documents', 'bookings', 'audit_logs', 'consent_records',
    'grievance_requests', 'background_jobs'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
  end loop;
end $$;

-- firm_users
create policy firm_users_select on public.firm_users
  for select to authenticated
  using ((select private.is_active_firm_user()));

create policy firm_users_manage_partner on public.firm_users
  for update to authenticated
  using ((select private.is_partner()))
  with check ((select private.is_partner()));

-- clients (no direct anon reads; writes happen via validated server action with secret key)
create policy clients_select on public.clients
  for select to authenticated
  using (
    (select private.is_partner())
    or exists (
      select 1 from public.matters m
      where m.client_id = clients.id and (select private.can_access_matter(m.id))
    )
  );

-- matters (partners see all; associates see assigned + intake/conflict queue; clerks see non-privileged queue)
create policy matters_select on public.matters
  for select to authenticated
  using ((select private.can_access_matter(id)));

create policy matters_update_counsel on public.matters
  for update to authenticated
  using (
    (select private.current_firm_role()) in ('partner'::public.firm_role, 'associate'::public.firm_role)
    and (select private.can_access_matter(id))
  )
  with check (
    (select private.current_firm_role()) in ('partner'::public.firm_role, 'associate'::public.firm_role)
  );

-- parties
create policy parties_select on public.parties
  for select to authenticated
  using ((select private.can_access_matter(matter_id)));

-- conflict_checks
create policy conflict_checks_select on public.conflict_checks
  for select to authenticated
  using ((select private.can_access_matter(matter_id)));

create policy conflict_checks_update_counsel on public.conflict_checks
  for update to authenticated
  using (
    (select private.current_firm_role()) in ('partner'::public.firm_role, 'associate'::public.firm_role)
    and (select private.can_access_matter(matter_id))
  )
  with check (
    (select private.current_firm_role()) in ('partner'::public.firm_role, 'associate'::public.firm_role)
  );

-- timeline_events
create policy timeline_events_select on public.timeline_events
  for select to authenticated
  using ((select private.can_access_matter(matter_id)));

-- documents (metadata only; private storage bucket policies restrict object reads)
create policy documents_select on public.documents
  for select to authenticated
  using ((select private.can_access_matter(matter_id)));

-- bookings
create policy bookings_select on public.bookings
  for select to authenticated
  using (
    (select private.is_partner())
    or advocate_id = (select auth.uid())
    or ((select private.current_firm_role()) in ('associate'::public.firm_role, 'clerk'::public.firm_role) and advocate_id is null)
  );

-- limitation_rules & court_holidays (read by authenticated staff; modified by partners only)
create policy limitation_rules_select on public.limitation_rules
  for select to authenticated
  using ((select private.is_active_firm_user()));

create policy limitation_rules_update_partner on public.limitation_rules
  for update to authenticated
  using ((select private.is_partner()))
  with check ((select private.is_partner()));

create policy court_holidays_select on public.court_holidays
  for select to authenticated
  using ((select private.is_active_firm_user()));

create policy court_holidays_update_partner on public.court_holidays
  for update to authenticated
  using ((select private.is_partner()))
  with check ((select private.is_partner()));

-- audit_logs (partners read only; append via service_role or authenticated insert)
create policy audit_logs_select_partner on public.audit_logs
  for select to authenticated
  using ((select private.is_partner()));

create policy audit_logs_insert_staff on public.audit_logs
  for insert to authenticated
  with check ((select private.is_active_firm_user()) and actor_id = (select auth.uid()));

-- consent_records & grievance_requests (partners only)
create policy consent_records_select_partner on public.consent_records
  for select to authenticated
  using ((select private.is_partner()));

create policy grievance_requests_select_partner on public.grievance_requests
  for select to authenticated
  using ((select private.is_partner()));

create policy grievance_requests_update_partner on public.grievance_requests
  for update to authenticated
  using ((select private.is_partner()))
  with check ((select private.is_partner()));

-- background_jobs (partners read-only; workers use service_role)
create policy background_jobs_select_partner on public.background_jobs
  for select to authenticated
  using ((select private.is_partner()));

-- ---------------------------------------------------------------------------
-- 7. Private Storage Bucket Note (run in Supabase SQL or Storage settings)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'matter-documents',
  'matter-documents',
  false,
  10485760,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ]
)
on conflict (id) do nothing;

-- Storage policies: upsert requires SELECT + INSERT + UPDATE
create policy matter_docs_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'matter-documents'
    and (select private.is_active_firm_user())
    and (select private.can_access_matter(((storage.foldername(name))[1])::uuid))
  );

create policy matter_docs_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'matter-documents'
    and (select private.is_active_firm_user())
    and (select private.can_access_matter(((storage.foldername(name))[1])::uuid))
  );
