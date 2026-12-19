-- =============================================================================
-- CELEBORA VIDEO STUDIO — GENERATED ADVERTISEMENTS
-- Admin-only. Rows are written and read by the server (service role); RLS is
-- enabled with no policies so anon/authenticated keys cannot touch the table.
-- At most one generation job (queued or rendering) may exist at a time.
-- =============================================================================

create table if not exists public.ad_videos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  status text not null default 'queued' check (status in ('queued', 'rendering', 'ready', 'failed')),
  progress integer not null default 0 check (progress between 0 and 100),
  stage text not null default 'Queued',
  error text,
  duration_seconds integer not null check (duration_seconds in (60, 90, 120)),
  aspect text not null check (aspect in ('16:9', '9:16', '1:1')),
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  fps integer not null default 25 check (fps > 0),
  voice text not null check (voice in ('female', 'male')),
  music text not null check (music in ('warm', 'elegant', 'none')),
  storage_path text,
  file_size bigint,
  created_by uuid references public.profiles(id) on delete set null,
  created_by_email text,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists ad_videos_created_idx on public.ad_videos (created_at desc);

-- Only one queued/rendering job may exist, preventing duplicate renders.
create unique index if not exists ad_videos_single_active_job
  on public.ad_videos ((status in ('queued', 'rendering')))
  where status in ('queued', 'rendering');

alter table public.ad_videos enable row level security;
revoke all on table public.ad_videos from anon, authenticated;
grant select, insert, update, delete on table public.ad_videos to service_role;

drop trigger if exists ad_videos_set_updated_at on public.ad_videos;
create trigger ad_videos_set_updated_at
  before update on public.ad_videos
  for each row execute function public.set_updated_at();

-- Private bucket for rendered MP4s. No storage policies are created: only the
-- service role (server) can read or write; clients use short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marketing-videos', 'marketing-videos', false, 536870912, array['video/mp4'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
