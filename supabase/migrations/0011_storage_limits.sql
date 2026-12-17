-- =============================================================================
-- STORAGE LIMITS: Classic 5 GB · Premium 15 GB · Luxury 30 GB
-- 1 GB = 1,073,741,824 bytes.
--
-- 1. Updates the live package allowances and their feature bullet (no user
--    uploads, websites, subscriptions or payment records are touched).
-- 2. Adds a shared usage function over the storage ground truth
--    (storage.objects in the private `media` bucket, owner folder = <uid>/…),
--    so every uploaded file counts: gallery media, thumbnails, covers, event
--    photos, avatars and approved/pending guest uploads.
-- 3. Enforces the allowance inside Supabase Storage itself with a trigger on
--    storage.objects, so uploads cannot exceed the owner's active package
--    limit even if the app API is bypassed.
-- 4. Adds per-account storage warning state so the near-limit email is sent
--    once per threshold per package cycle.
-- Safe to re-run.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Package allowances + feature copy
-- ---------------------------------------------------------------------------
update public.packages as p
set
  storage_limit_bytes = case p.slug
    when 'classic' then 5368709120   -- 5 GB
    when 'premium' then 16106127360  -- 15 GB
    when 'luxury' then 32212254720   -- 30 GB
  end,
  features = coalesce(
    (
      select jsonb_agg(
        case
          when elem like '%photo storage%' then
            case p.slug
              when 'classic' then '5 GB photo storage · online for 12 months'
              when 'premium' then '15 GB photo storage · online for 24 months'
              when 'luxury' then '30 GB photo storage · online for 36 months'
              else elem
            end
          else elem
        end
      )
      from jsonb_array_elements_text(p.features) as elem
    ),
    p.features
  )
where p.slug in ('classic', 'premium', 'luxury');

-- ---------------------------------------------------------------------------
-- Warning state on profiles (reset when a package is granted/renewed)
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists storage_warning_level smallint not null default 0;
alter table public.profiles add column if not exists storage_warning_sent_at timestamptz;

-- ---------------------------------------------------------------------------
-- Usage from Supabase Storage (all files under the owner's folder)
-- ---------------------------------------------------------------------------
create or replace function public.storage_usage_for_owner(p_owner uuid)
returns table (
  used_bytes bigint,
  image_bytes bigint,
  video_bytes bigint,
  other_bytes bigint,
  file_count bigint
)
language sql
stable
security definer
set search_path = storage, public
as $$
  select
    coalesce(sum(coalesce((o.metadata->>'size')::bigint, 0)), 0)::bigint,
    coalesce(sum(case when coalesce(o.metadata->>'mimetype', '') like 'image/%' then coalesce((o.metadata->>'size')::bigint, 0) else 0 end), 0)::bigint,
    coalesce(sum(case when coalesce(o.metadata->>'mimetype', '') like 'video/%' then coalesce((o.metadata->>'size')::bigint, 0) else 0 end), 0)::bigint,
    coalesce(sum(case when coalesce(o.metadata->>'mimetype', '') not like 'image/%' and coalesce(o.metadata->>'mimetype', '') not like 'video/%' then coalesce((o.metadata->>'size')::bigint, 0) else 0 end), 0)::bigint,
    count(*)::bigint
  from storage.objects o
  where o.bucket_id = 'media'
    and split_part(o.name, '/', 1) = p_owner::text;
$$;

revoke all on function public.storage_usage_for_owner(uuid) from public;
revoke execute on function public.storage_usage_for_owner(uuid) from anon, authenticated;
grant execute on function public.storage_usage_for_owner(uuid) to service_role;

create or replace function public.storage_usage_by_owner()
returns table (
  owner_id uuid,
  used_bytes bigint,
  image_bytes bigint,
  video_bytes bigint,
  other_bytes bigint,
  file_count bigint
)
language sql
stable
security definer
set search_path = storage, public
as $$
  with files as (
    select
      split_part(o.name, '/', 1) as owner_text,
      coalesce((o.metadata->>'size')::bigint, 0) as size_bytes,
      coalesce(o.metadata->>'mimetype', '') as mimetype
    from storage.objects o
    where o.bucket_id = 'media'
      and split_part(o.name, '/', 1) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  )
  select
    owner_text::uuid,
    coalesce(sum(size_bytes), 0)::bigint,
    coalesce(sum(case when mimetype like 'image/%' then size_bytes else 0 end), 0)::bigint,
    coalesce(sum(case when mimetype like 'video/%' then size_bytes else 0 end), 0)::bigint,
    coalesce(sum(case when mimetype not like 'image/%' and mimetype not like 'video/%' then size_bytes else 0 end), 0)::bigint,
    count(*)::bigint
  from files
  group by owner_text;
$$;

revoke all on function public.storage_usage_by_owner() from public;
revoke execute on function public.storage_usage_by_owner() from anon, authenticated;
grant execute on function public.storage_usage_by_owner() to service_role;

-- ---------------------------------------------------------------------------
-- Supabase Storage quota enforcement
-- Mirrors resolveEffectivePlan()/entitlementsFromPlan() in lib/packages.ts:
-- an active, unexpired package grants its storage_limit_bytes; otherwise the
-- 100 MB free draft allowance applies. Existing objects are never deleted.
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

  -- Free draft allowance (FREE_STORAGE_BYTES = 100 MB).
  if v_limit is null then
    v_limit := 104857600;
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
