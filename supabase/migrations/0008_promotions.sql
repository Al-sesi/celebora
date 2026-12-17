-- ---------------------------------------------------------------------------
-- Admin-controlled promotions (limited-time discounted pricing)
--
-- Additive only: existing packages, discounts and transactions are untouched.
-- Transaction rows gain snapshot columns so a discounted charge keeps its
-- original price, promotion reference and discount amount forever.
-- ---------------------------------------------------------------------------
create table if not exists public.promotions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  message text not null default 'Limited-Time Offer',
  discount_type text not null default 'percent' check (discount_type in ('percent', 'fixed')),
  value integer not null check (value > 0),
  starts_at timestamptz,
  expires_at timestamptz not null,
  active boolean not null default false,
  activated_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists promotions_window_idx on public.promotions (active, expires_at);

-- Per-plan pricing for a promotion. The original price is the strikethrough
-- anchor; the discounted price is the amount actually charged.
create table if not exists public.promotion_packages (
  id uuid primary key default gen_random_uuid(),
  promotion_id uuid not null references public.promotions (id) on delete cascade,
  package_slug text not null,
  original_price_minor bigint not null check (original_price_minor > 0),
  discounted_price_minor bigint not null check (discounted_price_minor >= 0),
  currency text not null default 'NGN',
  created_at timestamptz not null default now(),
  unique (promotion_id, package_slug),
  check (discounted_price_minor < original_price_minor)
);

create index if not exists promotion_packages_promotion_idx on public.promotion_packages (promotion_id);
create index if not exists promotion_packages_slug_idx on public.promotion_packages (package_slug);

drop trigger if exists promotions_set_updated_at on public.promotions;
create trigger promotions_set_updated_at before update on public.promotions
  for each row execute function public.set_updated_at();

-- Transaction snapshot columns (non-destructive).
alter table public.transactions add column if not exists original_amount_minor bigint not null default 0;
alter table public.transactions add column if not exists promotion_id uuid references public.promotions (id) on delete set null;
alter table public.transactions add column if not exists promotion_name text;
alter table public.transactions add column if not exists promotion_discount_minor bigint not null default 0;

update public.transactions
set original_amount_minor = amount_minor + discount_amount_minor
where original_amount_minor = 0 and (amount_minor + discount_amount_minor) > 0;

create index if not exists transactions_promotion_idx on public.transactions (promotion_id) where promotion_id is not null;

-- RLS: promotions are managed by server code (service role after requireAdmin)
-- and by signed-in admins only. Members and anonymous visitors cannot read or
-- write draft/paused promotions directly.
alter table public.promotions enable row level security;
alter table public.promotion_packages enable row level security;

revoke all on public.promotions, public.promotion_packages from anon;
revoke all on public.promotions, public.promotion_packages from authenticated;
grant select, insert, update, delete on public.promotions, public.promotion_packages to service_role;

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'super_admin')
  );
$$;

revoke all on function public.is_admin_user() from public;
grant execute on function public.is_admin_user() to authenticated;

grant select, insert, update, delete on public.promotions, public.promotion_packages to authenticated;

drop policy if exists "promotions_admin_all" on public.promotions;
create policy "promotions_admin_all" on public.promotions
  for all to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());

drop policy if exists "promotion_packages_admin_all" on public.promotion_packages;
create policy "promotion_packages_admin_all" on public.promotion_packages
  for all to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());
