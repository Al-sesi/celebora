-- =============================================================================
-- CELEBRA — PHASE 4: PAYMENTS, PACKAGES, ADMIN & PLATFORM SETTINGS
-- Run after 0001_schema.sql -> 0002_rls.sql -> 0003_storage.sql
-- Safe to re-run.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Profiles: roles, suspension, plan lifecycle
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists role text not null default 'user';
alter table public.profiles add column if not exists suspended_at timestamptz;
alter table public.profiles add column if not exists plan_started_at timestamptz;
alter table public.profiles add column if not exists plan_expires_at timestamptz;
alter table public.profiles add column if not exists plan_status text not null default 'none';
alter table public.profiles add column if not exists plan_reminder_sent_at timestamptz;

do $$
begin
  -- Drop the old fixed-tier check so administrator-defined package slugs work.
  if exists (
    select 1 from pg_constraint
    where conname = 'profiles_plan_check' and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles drop constraint profiles_plan_check;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_role_check' and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_role_check check (role in ('user', 'support', 'moderator', 'admin', 'super_admin'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_plan_status_check' and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_plan_status_check check (plan_status in ('none', 'active', 'expired', 'cancelled'));
  end if;
end $$;

alter table public.profiles alter column plan set default 'none';

-- Column-level protection: signed-in users may only edit their own profile
-- fields. plan / role / plan_status can only be changed by trusted server code.
revoke insert, update, delete on public.profiles from authenticated;
grant update (full_name, phone, avatar_url, updated_at) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Packages (admin-managed pricing & entitlements). Prices are stored in the
-- currency's minor unit (kobo for NGN).
-- ---------------------------------------------------------------------------
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tagline text not null default '',
  description text not null default '',
  price_minor bigint not null default 0 check (price_minor >= 0),
  currency text not null default 'NGN',
  billing_note text not null default 'One-time payment',
  cta_label text not null default 'Choose plan',
  features jsonb not null default '[]'::jsonb,
  storage_limit_bytes bigint not null default 1073741824 check (storage_limit_bytes >= 0),
  hosting_duration_days integer not null default 365 check (hosting_duration_days >= 0),
  max_templates integer not null default 0,
  rsvp_enabled boolean not null default true,
  guest_uploads_enabled boolean not null default false,
  gallery_limit integer not null default 60,
  video_limit integer not null default 3,
  custom_domain_enabled boolean not null default false,
  max_events integer not null default 2,
  status text not null default 'active' check (status in ('active', 'inactive', 'archived')),
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.packages add column if not exists billing_note text not null default 'One-time payment';
alter table public.packages add column if not exists cta_label text not null default 'Choose plan';

insert into public.packages (
  slug, name, tagline, description, price_minor, currency, billing_note, cta_label, features,
  storage_limit_bytes, hosting_duration_days, max_templates, rsvp_enabled, guest_uploads_enabled,
  gallery_limit, video_limit, custom_domain_enabled, max_events, status, featured, sort_order
) values
(
  'classic', 'Classic',
  'Everything you need for a beautiful celebration page.',
  'A polished celebration website with the essentials — your story, photos, event details and RSVP.',
  2500000, 'NGN', 'One-time payment', 'Create Your Website',
  '["One beautifully designed celebration website","Your story, photos and event details","Up to 2 events in the schedule","Unique shareable link with QR code","RSVP and guest messages","1 GB photo storage · online for 12 months"]'::jsonb,
  1073741824, 365, 6, true, false, 60, 3, false, 2, 'active', false, 1
),
(
  'premium', 'Premium',
  'For celebrations with more to share.',
  'More designs, guest photo uploads, larger galleries and more events for multi-day celebrations.',
  5500000, 'NGN', 'One-time payment', 'Create Your Website',
  '["Everything in Classic","All 10 templates","Up to 8 events in the schedule","Guest photo and video uploads with moderation","Galleries up to 300 photos and 15 videos","5 GB photo storage · online for 24 months"]'::jsonb,
  5368709120, 730, 0, true, true, 300, 15, false, 8, 'active', true, 2
),
(
  'luxury', 'Luxury',
  'The full, bespoke celebration experience.',
  'The complete digital memories platform: expanded media, custom domain and priority hosting.',
  12000000, 'NGN', 'One-time payment', 'Create Your Website',
  '["Everything in Premium","Custom domain support","Galleries up to 2,000 photos and 100 videos","Up to 30 events in the schedule","25 GB photo storage · online for 36 months","Priority assistance throughout"]'::jsonb,
  26843545600, 1095, 0, true, true, 2000, 100, true, 30, 'active', false, 3
)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Templates registry (overlays the built-in designs with admin-managed
-- metadata, preview images, availability and package access).
-- ---------------------------------------------------------------------------
create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  style text,
  base_slug text not null,
  description text,
  features jsonb,
  image_url text,
  accent text,
  categories jsonb,
  package_slugs jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.templates (slug, name, style, base_slug, sort_order, featured, active) values
  ('aurelia',  'Aurelia',  'Luxury',            'aurelia',  1,  true,  true),
  ('lumen',    'Lumen',    'Minimalist',        'lumen',    2,  false, true),
  ('adaeze',   'Adaeze',   'Traditional African','adaeze',  3,  false, true),
  ('rosalie',  'Rosalie',  'Romantic Floral',   'rosalie',  4,  false, true),
  ('fete',     'Fête',     'Modern Birthday',   'fete',     5,  false, true),
  ('laurel',   'Laurel',   'Elegant Graduation','laurel',   6,  false, true),
  ('meridian', 'Meridian', 'Luxury Corporate',  'meridian', 7,  false, true),
  ('heirloom', 'Heirloom', 'Classic & Vintage', 'heirloom', 8,  false, true),
  ('monarch',  'Monarch',  'Royal',             'monarch',  9,  false, true),
  ('verve',    'Verve',    'Contemporary',      'verve',    10, false, true)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Discount codes
-- ---------------------------------------------------------------------------
create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  type text not null default 'percent' check (type in ('percent', 'fixed')),
  value integer not null check (value > 0),
  starts_at timestamptz,
  expires_at timestamptz,
  max_uses integer check (max_uses is null or max_uses > 0),
  uses integer not null default 0,
  package_slugs jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Payment transactions (one row per Paystack checkout attempt)
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid not null references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  package_id uuid references public.packages (id) on delete set null,
  package_slug text not null,
  package_name text not null,
  amount_minor bigint not null check (amount_minor >= 0),
  currency text not null default 'NGN',
  status text not null default 'pending' check (status in ('pending', 'success', 'failed', 'abandoned', 'refunded')),
  channel text,
  discount_id uuid references public.discounts (id) on delete set null,
  discount_code text,
  discount_amount_minor bigint not null default 0,
  customer_email text,
  authorization_url text,
  gateway_response jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists transactions_user_idx on public.transactions (user_id, created_at desc);
create index if not exists transactions_status_idx on public.transactions (status, created_at desc);
create index if not exists transactions_package_idx on public.transactions (package_slug, status);

-- ---------------------------------------------------------------------------
-- Admin audit log
-- ---------------------------------------------------------------------------
create table if not exists public.audit_log (
  id bigint generated by default as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  actor_email text,
  actor_role text,
  action text not null,
  target_type text,
  target_id text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_created_idx on public.audit_log (created_at desc);

-- ---------------------------------------------------------------------------
-- Email delivery log (only "sent" when the provider confirms it)
-- ---------------------------------------------------------------------------
create table if not exists public.email_log (
  id bigint generated by default as identity primary key,
  to_email text not null,
  template text not null,
  subject text not null,
  status text not null check (status in ('sent', 'failed', 'skipped')),
  provider text,
  provider_id text,
  error text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists email_log_created_idx on public.email_log (created_at desc);

-- ---------------------------------------------------------------------------
-- Public website reports
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  reason text not null,
  detail text,
  reporter_email text,
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null
);

create index if not exists reports_status_idx on public.reports (status, created_at desc);

-- ---------------------------------------------------------------------------
-- Custom domains (entered ≠ verified ≠ connected)
-- ---------------------------------------------------------------------------
create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  domain text not null unique,
  status text not null default 'pending' check (status in ('pending', 'verified', 'connected', 'error')),
  verification_token text not null,
  verified_at timestamptz,
  ssl_status text not null default 'pending' check (ssl_status in ('pending', 'active', 'error')),
  last_checked_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists domains_project_idx on public.domains (project_id);
create index if not exists domains_owner_idx on public.domains (owner_id);

-- ---------------------------------------------------------------------------
-- Platform settings (key → jsonb)
-- ---------------------------------------------------------------------------
create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
drop trigger if exists packages_set_updated_at on public.packages;
create trigger packages_set_updated_at before update on public.packages
  for each row execute function public.set_updated_at();

drop trigger if exists templates_set_updated_at on public.templates;
create trigger templates_set_updated_at before update on public.templates
  for each row execute function public.set_updated_at();

drop trigger if exists discounts_set_updated_at on public.discounts;
create trigger discounts_set_updated_at before update on public.discounts
  for each row execute function public.set_updated_at();

drop trigger if exists transactions_set_updated_at on public.transactions;
create trigger transactions_set_updated_at before update on public.transactions
  for each row execute function public.set_updated_at();

drop trigger if exists domains_set_updated_at on public.domains;
create trigger domains_set_updated_at before update on public.domains
  for each row execute function public.set_updated_at();

drop trigger if exists platform_settings_set_updated_at on public.platform_settings;
create trigger platform_settings_set_updated_at before update on public.platform_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS: new tables are server-managed. Signed-in users may read the public
-- catalogue only; everything else is reached through server code that checks
-- roles and ownership first.
-- ---------------------------------------------------------------------------
alter table public.packages enable row level security;
alter table public.templates enable row level security;
alter table public.discounts enable row level security;
alter table public.transactions enable row level security;
alter table public.audit_log enable row level security;
alter table public.email_log enable row level security;
alter table public.reports enable row level security;
alter table public.domains enable row level security;
alter table public.platform_settings enable row level security;

revoke all on public.packages, public.templates, public.discounts, public.transactions,
  public.audit_log, public.email_log, public.reports, public.domains, public.platform_settings from anon;
revoke all on public.packages, public.templates, public.discounts, public.transactions,
  public.audit_log, public.email_log, public.reports, public.domains, public.platform_settings from authenticated;

grant select on public.packages, public.templates to authenticated;
grant select, insert, update, delete on public.packages, public.templates, public.discounts, public.transactions,
  public.audit_log, public.email_log, public.reports, public.domains, public.platform_settings to service_role;

drop policy if exists "packages_read_active" on public.packages;
create policy "packages_read_active" on public.packages
  for select to authenticated using (status <> 'archived');

drop policy if exists "templates_read_active" on public.templates;
create policy "templates_read_active" on public.templates
  for select to authenticated using (active = true);

-- Owners may read transactions and domains for their own account/projects.
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "domains_select_own" on public.domains;
create policy "domains_select_own" on public.domains
  for select to authenticated using (owner_id = auth.uid());

grant select on public.transactions, public.domains to authenticated;

-- New sign-ups start with no paid plan until a verified payment grants one.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, plan, plan_status)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    'none',
    'none'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Atomic discount usage counter, called only by the server (service role) once a payment is verified.
create or replace function public.increment_discount_use(p_discount_id uuid)
returns void
language sql
as $$
  update public.discounts set uses = uses + 1 where id = p_discount_id;
$$;
revoke all on function public.increment_discount_use(uuid) from public;
revoke execute on function public.increment_discount_use(uuid) from anon, authenticated;
grant execute on function public.increment_discount_use(uuid) to service_role;
