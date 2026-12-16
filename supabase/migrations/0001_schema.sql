-- =============================================================================
-- CELEBRA — CORE SCHEMA (Phase 2 + Phase 3)
-- Run in order: 0001_schema.sql -> 0002_rls.sql -> 0003_storage.sql
-- =============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Profiles (mirrors auth.users, created automatically on signup)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  avatar_url text,
  plan text not null default 'classic' check (plan in ('classic', 'premium', 'luxury')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Projects (celebration websites)
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  title text not null default 'Untitled celebration',
  slug text,
  occasion_category text not null,
  occasion_slug text not null,
  custom_occasion text,
  template_slug text not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  content jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_owner_idx on public.projects (owner_id, updated_at desc);
create unique index if not exists projects_slug_lower_idx on public.projects (lower(slug)) where slug is not null;
create index if not exists projects_published_idx on public.projects (status, slug) where status = 'published';

-- ---------------------------------------------------------------------------
-- Events belonging to a celebration (multiple events / schedule)
-- ---------------------------------------------------------------------------
create table if not exists public.project_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null default 'Event',
  event_date date,
  start_time text,
  end_time text,
  venue text,
  address text,
  description text,
  dress_code text,
  image_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists project_events_project_idx on public.project_events (project_id, sort_order);

-- ---------------------------------------------------------------------------
-- Gallery albums
-- ---------------------------------------------------------------------------
create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists albums_project_idx on public.albums (project_id, sort_order);

-- ---------------------------------------------------------------------------
-- Media (photographs and videos). Files live in private storage bucket "media";
-- only paths, metadata and captions are stored here.
-- ---------------------------------------------------------------------------
create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  album_id uuid references public.albums (id) on delete set null,
  kind text not null default 'image' check (kind in ('image', 'video')),
  storage_path text not null,
  thumb_path text,
  caption text,
  description text,
  width integer,
  height integer,
  size_bytes bigint not null default 0,
  source text not null default 'owner' check (source in ('owner', 'guest')),
  contributor_name text,
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists media_project_idx on public.media (project_id, status, sort_order);
create index if not exists media_album_idx on public.media (album_id);
create index if not exists media_owner_idx on public.media (owner_id);

-- ---------------------------------------------------------------------------
-- RSVPs
-- attending: true = confirmed, false = declined, null = maybe / pending
-- ---------------------------------------------------------------------------
create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  guest_name text not null,
  email text,
  attending boolean,
  party_size integer not null default 1 check (party_size >= 1 and party_size <= 50),
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rsvps_project_idx on public.rsvps (project_id, created_at desc);
create unique index if not exists rsvps_project_email_idx on public.rsvps (project_id, lower(email))
  where email is not null and email <> '';

-- ---------------------------------------------------------------------------
-- Owner-facing activity feed
-- ---------------------------------------------------------------------------
create table if not exists public.activity_log (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  action text not null,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists activity_owner_idx on public.activity_log (owner_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Site analytics (first-party, no raw IP addresses stored)
-- ---------------------------------------------------------------------------
create table if not exists public.analytics_events (
  id bigint generated by default as identity primary key,
  project_id uuid not null references public.projects (id) on delete cascade,
  event_type text not null check (event_type in ('visit', 'gallery_view', 'rsvp_submitted', 'download', 'guest_upload')),
  visitor_hash text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists analytics_project_idx on public.analytics_events (project_id, event_type, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists project_events_set_updated_at on public.project_events;
create trigger project_events_set_updated_at before update on public.project_events
  for each row execute function public.set_updated_at();

drop trigger if exists albums_set_updated_at on public.albums;
create trigger albums_set_updated_at before update on public.albums
  for each row execute function public.set_updated_at();

drop trigger if exists media_set_updated_at on public.media;
create trigger media_set_updated_at before update on public.media
  for each row execute function public.set_updated_at();

drop trigger if exists rsvps_set_updated_at on public.rsvps;
create trigger rsvps_set_updated_at before update on public.rsvps
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Create a profile row for every new auth user
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
