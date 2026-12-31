-- Defense-in-Depth RLS, AAL2 MFA, Privilege, Storage, and Slot Duration Hardening
-- 1. Revoke all direct privileges on audit_logs from anon.
-- 2. Enforce AAL2 MFA at the database layer inside authorization helpers when mfa_verified_required = true.
-- 3. Tighten WITH CHECK clauses on matters, conflict_checks, and audit_logs to prevent privilege/role spoofing.
-- 4. Replace short-circuit-dependent storage folder UUID casts with private.safe_uuid(text).
-- 5. Enforce 30-minute consultation slot duration at the DB layer to prevent slot-lock DoS.
-- 6. Revoke direct execution of internal trigger functions from public/anon.

revoke all on table public.audit_logs from anon;
revoke execute on function private.prevent_audit_log_mutation() from public, anon;
revoke execute on function private.set_updated_at() from public, anon;

-- Safe UUID parser that never throws 22P02 regardless of PostgreSQL predicate evaluation order
create or replace function private.safe_uuid(p_text text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  if p_text is null or p_text !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return null;
  end if;
  return p_text::uuid;
end;
$$;

revoke execute on function private.safe_uuid(text) from public, anon;
grant execute on function private.safe_uuid(text) to authenticated;

-- Enforce AAL2 MFA inside DB-layer authorization helpers whenever mfa_verified_required is enabled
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
    and (
      not fu.mfa_verified_required
      or coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
    )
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
      and (
        not fu.mfa_verified_required
        or coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
      )
  );
$$;

create or replace function private.can_access_matter(p_matter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_matter_id is not null and exists (
    select 1
    from public.matters m
    join public.firm_users fu on fu.id = (select auth.uid()) and fu.is_active = true
    where m.id = p_matter_id
      and (
        not fu.mfa_verified_required
        or coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
      )
      and (
        fu.role = 'partner'::public.firm_role
        or (fu.role = 'associate'::public.firm_role and (m.assigned_to = fu.id or m.status in ('intake', 'conflict_review')))
        or (fu.role = 'clerk'::public.firm_role and m.status in ('intake', 'conflict_review', 'under_review'))
      )
  );
$$;

revoke execute on function private.current_firm_role() from public, anon;
revoke execute on function private.is_active_firm_user() from public, anon;
revoke execute on function private.can_access_matter(uuid) from public, anon;
grant execute on function private.current_firm_role() to authenticated;
grant execute on function private.is_active_firm_user() to authenticated;
grant execute on function private.can_access_matter(uuid) to authenticated;

-- Tighten matters update policy so WITH CHECK enforces access boundaries too
drop policy if exists matters_update_counsel on public.matters;
create policy matters_update_counsel on public.matters
  for update to authenticated
  using (
    (select private.current_firm_role()) in ('partner'::public.firm_role, 'associate'::public.firm_role)
    and (select private.can_access_matter(id))
  )
  with check (
    (select private.is_partner())
    or (
      (select private.current_firm_role()) = 'associate'::public.firm_role
      and (select private.can_access_matter(id))
    )
  );

-- Prevent associates from directly mutating partner-only columns via PostgREST
create or replace function private.enforce_matter_column_rbac()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.firm_role;
begin
  -- Allow service_role / postgres internal migrations & server actions that already enforce RBAC
  if (select auth.uid()) is null then
    return new;
  end if;

  v_role := (select private.current_firm_role());
  if v_role = 'partner'::public.firm_role then
    return new;
  end if;

  if new.assigned_to is distinct from old.assigned_to then
    raise exception 'Only partners can reassign matters';
  end if;
  if new.legal_hold is distinct from old.legal_hold then
    raise exception 'Only partners can modify legal hold status';
  end if;
  if new.limitation_override_date is distinct from old.limitation_override_date
     or new.limitation_override_reason is distinct from old.limitation_override_reason
     or new.limitation_override_by is distinct from old.limitation_override_by
     or new.limitation_override_at is distinct from old.limitation_override_at then
    raise exception 'Only partners can override limitation dates';
  end if;

  return new;
end;
$$;

revoke execute on function private.enforce_matter_column_rbac() from public, anon;
drop trigger if exists trg_matters_column_rbac on public.matters;
create trigger trg_matters_column_rbac
  before update on public.matters
  for each row execute function private.enforce_matter_column_rbac();

-- Tighten conflict_checks update policy WITH CHECK
drop policy if exists conflict_checks_update_counsel on public.conflict_checks;
create policy conflict_checks_update_counsel on public.conflict_checks
  for update to authenticated
  using (
    (select private.current_firm_role()) in ('partner'::public.firm_role, 'associate'::public.firm_role)
    and (select private.can_access_matter(matter_id))
  )
  with check (
    (select private.current_firm_role()) in ('partner'::public.firm_role, 'associate'::public.firm_role)
    and (select private.can_access_matter(matter_id))
    and (manual_decision_by is null or manual_decision_by = (select auth.uid()))
  );

-- Prevent authenticated users from spoofing actor_role in audit_logs inserts
drop policy if exists audit_logs_insert_staff on public.audit_logs;
create policy audit_logs_insert_staff on public.audit_logs
  for insert to authenticated
  with check (
    (select private.is_active_firm_user())
    and actor_id = (select auth.uid())
    and actor_role = (select private.current_firm_role())
  );

-- Replace storage policies using private.safe_uuid to eliminate cast-order errors and guard UPDATE target
drop policy if exists matter_docs_select on storage.objects;
create policy matter_docs_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'matter-documents'
    and (select private.is_active_firm_user())
    and (select private.can_access_matter((select private.safe_uuid((storage.foldername(name))[1]))))
  );

drop policy if exists matter_docs_insert on storage.objects;
create policy matter_docs_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'matter-documents'
    and (select private.is_active_firm_user())
    and (select private.can_access_matter((select private.safe_uuid((storage.foldername(name))[1]))))
  );

drop policy if exists matter_docs_update on storage.objects;
create policy matter_docs_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'matter-documents'
    and (select private.is_partner())
    and (select private.safe_uuid((storage.foldername(name))[1])) is not null
  )
  with check (
    bucket_id = 'matter-documents'
    and (select private.is_partner())
    and (select private.safe_uuid((storage.foldername(name))[1])) is not null
  );

-- Enforce exact 30-minute duration on bookings to block multi-year slot-lock DoS at DB level
do $$ begin
  if not exists (
    select 1 from pg_constraint where conname = 'bookings_slot_duration_30m'
  ) then
    alter table public.bookings
      add constraint bookings_slot_duration_30m
      check (slot_end_utc - slot_start_utc = interval '30 minutes')
      not valid;
  end if;
end $$;
