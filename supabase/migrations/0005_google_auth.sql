-- =============================================================================
-- CELEBRA — GOOGLE AUTHENTICATION (Phase 4 additional update)
-- Run after 0001–0004. Idempotent: safe to re-run.
-- =============================================================================

-- Durable record of the sign-in provider and provider account id (e.g. Google
-- `sub`). Supabase already keeps these in auth.identities; profiles mirrors
-- them for account management and auditing. The server callback populates them.
alter table public.profiles add column if not exists auth_provider text;
alter table public.profiles add column if not exists provider_account_id text;

-- New sign-ups (Google or email) get a usable display name and, for Google
-- accounts that return one, a profile picture. Existing profile rows are left
-- untouched on conflict.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, avatar_url, auth_provider, plan, plan_status)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Friend'
    ),
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
    ),
    coalesce(nullif(trim(new.raw_app_meta_data ->> 'provider'), ''), 'email'),
    'none',
    'none'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
