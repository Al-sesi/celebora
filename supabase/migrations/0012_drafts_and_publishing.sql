-- =============================================================================
-- FREE EDITING + PUBLISH-TIME PAYMENT + 14-DAY DRAFT EXPIRATION
--
-- 1. Projects gain publishing lifecycle state (`publish_state`), an immutable
--    draft expiration timestamp (`expires_at`), a publish request marker and
--    reminder markers used by the draft cleanup cron.
-- 2. Every unpaid, unpublished draft expires exactly 14 days (336 hours) after
--    creation. Editing, previewing, logging in, saving or paying never extends
--    (or resets) the deadline; only a successful publish clears it. Published
--    (and previously published / unpublished) websites are never expired.
-- 3. A BEFORE INSERT/UPDATE trigger enforces all of the above in the database
--    itself, so changing browser dates, editing requests or calling the API
--    directly cannot extend a draft, forge a publish or rewrite history.
-- 4. The storage quota trigger now reads the administrator-configured temporary
--    draft storage limit (`draftStorageLimitMb`, default 100 MB) instead of a
--    hardcoded value.
-- Safe to re-run.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------
alter table public.projects add column if not exists publish_state text not null default 'draft';
alter table public.projects add column if not exists expires_at timestamptz;
alter table public.projects add column if not exists publish_requested_at timestamptz;
alter table public.projects add column if not exists draft_reminder_3d_sent_at timestamptz;
alter table public.projects add column if not exists draft_reminder_24h_sent_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'projects_publish_state_check'
      and conrelid = 'public.projects'::regclass
  ) then
    alter table public.projects
      add constraint projects_publish_state_check
      check (publish_state in ('draft', 'awaiting_payment', 'paid', 'published', 'unpublished'));
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Admin-configurable limits (read from platform_settings key = 'platform')
-- ---------------------------------------------------------------------------
create or replace function public.draft_retention_days()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select greatest(1, least(14, coalesce(
    (select case when value->>'draftRetentionDays' ~ '^[0-9]+$' then (value->>'draftRetentionDays')::int end
       from public.platform_settings
      where key = 'platform'),
    14)));
$$;

revoke all on function public.draft_retention_days() from public;
revoke execute on function public.draft_retention_days() from anon, authenticated;

create or replace function public.draft_storage_limit_bytes()
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select greatest(10, least(2048, coalesce(
    (select case when value->>'draftStorageLimitMb' ~ '^[0-9]+$' then (value->>'draftStorageLimitMb')::int end
       from public.platform_settings
      where key = 'platform'),
    100)))::bigint * 1048576;
$$;

revoke all on function public.draft_storage_limit_bytes() from public;
revoke execute on function public.draft_storage_limit_bytes() from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Backfill existing rows (before the guard trigger exists)
-- ---------------------------------------------------------------------------
update public.projects
   set publish_state = case
     when status = 'published' then 'published'
     when published_at is not null then 'unpublished'
     else 'draft'
   end;

update public.projects
   set expires_at = coalesce(created_at, now()) + make_interval(days => public.draft_retention_days())
 where status <> 'published'
   and published_at is null
   and expires_at is null;

update public.projects
   set expires_at = null
 where status = 'published' or published_at is not null;

create index if not exists projects_draft_expiry_idx
  on public.projects (expires_at)
  where published_at is null;

-- ---------------------------------------------------------------------------
-- Draft expiry + publishing guard
-- Owners may keep editing their rows directly (RLS), so the trigger itself
-- must guarantee: drafts always expire 14 days after creation, the deadline
-- is immutable, and only the service role (server actions after verifying
-- payment/ownership) can publish or change the publishing lifecycle.
-- ---------------------------------------------------------------------------
create or replace function public.projects_draft_expiry_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_service boolean;
begin
  v_service := (
    coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role'
    or coalesce(current_setting('role', true), '') = 'service_role'
  );

  if tg_op = 'INSERT' then
    if not v_service and (new.status = 'published' or new.published_at is not null) then
      raise exception 'Publishing requires a verified package.' using errcode = '42501';
    end if;
    if new.status = 'published' then
      new.expires_at := null;
      new.publish_state := 'published';
    else
      new.expires_at := coalesce(new.created_at, now()) + make_interval(days => public.draft_retention_days());
      if new.published_at is not null then
        new.publish_state := 'unpublished';
      elsif not v_service or new.publish_state not in ('draft', 'awaiting_payment', 'paid', 'unpublished') then
        new.publish_state := 'draft';
      end if;
    end if;
    return new;
  end if;

  -- UPDATE
  if not v_service then
    -- Owner (authenticated) updates: never publish, never move the deadline,
    -- never touch lifecycle or reminder bookkeeping.
    if old.status is distinct from 'published' and new.status = 'published' then
      raise exception 'Publishing requires a verified package.' using errcode = '42501';
    end if;
    if old.published_at is null and new.published_at is not null then
      raise exception 'Publishing requires a verified package.' using errcode = '42501';
    end if;
    new.published_at := old.published_at;
    new.publish_state := old.publish_state;
    new.publish_requested_at := old.publish_requested_at;
    new.draft_reminder_3d_sent_at := old.draft_reminder_3d_sent_at;
    new.draft_reminder_24h_sent_at := old.draft_reminder_24h_sent_at;
    if new.status = 'published' then
      new.expires_at := null;
    elsif old.expires_at is not null then
      new.expires_at := old.expires_at;
    else
      new.expires_at := null;
    end if;
    return new;
  end if;

  -- Service role transitions (publish, unpublish, awaiting payment, paid, cron).
  if new.status = 'published' then
    new.expires_at := null;
    new.publish_state := 'published';
  elsif old.status = 'published' then
    -- Taken offline after being live: never re-enters the draft expiry clock.
    new.expires_at := null;
    new.publish_state := 'unpublished';
  elsif old.published_at is not null then
    -- Previously published, currently offline: exempt from draft expiry.
    new.expires_at := null;
    if new.publish_state = 'published' then
      new.publish_state := 'unpublished';
    end if;
  elsif old.expires_at is not null then
    -- Never-published draft: the deadline is immutable, even when paid or edited.
    new.expires_at := old.expires_at;
  else
    new.expires_at := coalesce(old.created_at, now()) + make_interval(days => public.draft_retention_days());
  end if;
  return new;
end;
$$;

drop trigger if exists projects_draft_expiry_guard on public.projects;
create trigger projects_draft_expiry_guard
  before insert or update on public.projects
  for each row execute function public.projects_draft_expiry_guard();

-- ---------------------------------------------------------------------------
-- Storage quota: free draft allowance is admin-configurable (default 100 MB)
-- ---------------------------------------------------------------------------
create or replace function public.enforce_media_storage_quota()
returns trigger
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_owner_text text := split_part(NEW.name, '/', 1);
  v_owner uuid;
  v_plan text;
  v_status text;
  v_expires timestamptz;
  v_limit bigint;
  v_new_size bigint := greatest(0, coalesce((NEW.metadata->>'size')::bigint, 0));
  v_used bigint := 0;
begin
  if NEW.bucket_id <> 'media' then
    return NEW;
  end if;

  begin
    v_owner := v_owner_text::uuid;
  exception when others then
    -- Not an owner folder (for example admin template previews under templates/…).
    return NEW;
  end;

  select p.plan, p.plan_status, p.plan_expires_at
    into v_plan, v_status, v_expires
    from public.profiles p
   where p.id = v_owner;

  if v_plan is not null and v_plan <> '' and v_plan <> 'none'
     and v_status is distinct from 'cancelled'
     and (
       (v_expires is not null and v_expires > now())
       or (v_expires is null and v_status = 'active')
     ) then
    select pk.storage_limit_bytes into v_limit
      from public.packages pk
     where pk.slug = v_plan
     limit 1;
  end if;

  -- Temporary draft allowance for accounts without an active package.
  if v_limit is null then
    v_limit := public.draft_storage_limit_bytes();
  end if;

  select coalesce(sum(coalesce((o.metadata->>'size')::bigint, 0)), 0)
    into v_used
    from storage.objects o
   where o.bucket_id = 'media'
     and split_part(o.name, '/', 1) = v_owner_text
     and o.name <> coalesce(case when tg_op = 'UPDATE' then OLD.name else null end, '');

  if v_used + v_new_size > v_limit then
    raise exception 'Storage limit reached (% GB included). Upgrade your package or remove files to upload more.',
      rtrim(rtrim(round(v_limit::numeric / 1073741824.0, 2)::text, '0'), '.')
      using errcode = 'check_violation';
  end if;

  return NEW;
end;
$$;

revoke all on function public.enforce_media_storage_quota() from public;
revoke execute on function public.enforce_media_storage_quota() from anon, authenticated;

drop trigger if exists enforce_media_storage_quota on storage.objects;
create trigger enforce_media_storage_quota
  before insert or update of name, metadata, bucket_id on storage.objects
  for each row execute function public.enforce_media_storage_quota();
