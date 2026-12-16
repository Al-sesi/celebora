-- =============================================================================
-- CELEBRA — ROW LEVEL SECURITY
-- Owners may only touch their own rows. Public/guest operations are performed
-- server-side with the service role after explicit validation in the app.
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_events enable row level security;
alter table public.albums enable row level security;
alter table public.media enable row level security;
alter table public.rsvps enable row level security;
alter table public.activity_log enable row level security;
alter table public.analytics_events enable row level security;

-- Table privileges: authenticated users get CRUD gated by RLS; anon gets none.
revoke all on public.profiles, public.projects, public.project_events, public.albums,
  public.media, public.rsvps, public.activity_log, public.analytics_events from anon;
grant select, insert, update, delete on public.profiles, public.projects, public.project_events,
  public.albums, public.media, public.rsvps, public.activity_log, public.analytics_events to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
drop policy if exists "projects_owner_all" on public.projects;
create policy "projects_owner_all" on public.projects
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- project_events (ownership through parent project)
-- ---------------------------------------------------------------------------
drop policy if exists "project_events_owner_all" on public.project_events;
create policy "project_events_owner_all" on public.project_events
  for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- albums
-- ---------------------------------------------------------------------------
drop policy if exists "albums_owner_all" on public.albums;
create policy "albums_owner_all" on public.albums
  for all to authenticated
  using (owner_id = auth.uid() and exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()))
  with check (owner_id = auth.uid() and exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- media
-- ---------------------------------------------------------------------------
drop policy if exists "media_owner_all" on public.media;
create policy "media_owner_all" on public.media
  for all to authenticated
  using (owner_id = auth.uid() and exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()))
  with check (owner_id = auth.uid() and exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- rsvps (owner reads/manages via parent project; guests submit through server)
-- ---------------------------------------------------------------------------
drop policy if exists "rsvps_owner_all" on public.rsvps;
create policy "rsvps_owner_all" on public.rsvps
  for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));

-- ---------------------------------------------------------------------------
-- activity_log
-- ---------------------------------------------------------------------------
drop policy if exists "activity_owner_all" on public.activity_log;
create policy "activity_owner_all" on public.activity_log
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- analytics_events (owner reads; server logs with service role)
-- ---------------------------------------------------------------------------
drop policy if exists "analytics_owner_select" on public.analytics_events;
create policy "analytics_owner_select" on public.analytics_events
  for select to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = auth.uid()));
