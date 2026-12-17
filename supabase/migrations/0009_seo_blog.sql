-- Blog / resource centre tables and per-website search indexing preference.

create table if not exists public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.blog_articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  body text not null default '',
  category_id uuid references public.blog_categories (id) on delete set null,
  cover_image text not null default '',
  cover_alt text not null default '',
  author_name text not null default '',
  author_role text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_articles_status_idx on public.blog_articles (status, published_at desc);
create index if not exists blog_articles_category_idx on public.blog_articles (category_id);

drop trigger if exists blog_categories_set_updated_at on public.blog_categories;
create trigger blog_categories_set_updated_at before update on public.blog_categories
  for each row execute function public.set_updated_at();

drop trigger if exists blog_articles_set_updated_at on public.blog_articles;
create trigger blog_articles_set_updated_at before update on public.blog_articles
  for each row execute function public.set_updated_at();

-- Owner preference: may this published celebration website appear in search
-- engines? Stored as a column so it can be read and toggled independently of
-- the JSON settings blob. Password-protected and unpublished sites are never
-- indexable regardless of this value (enforced in the renderer and sitemap).
alter table public.projects add column if not exists search_indexing boolean not null default true;

-- RLS: public reads go through server code that filters to published rows;
-- signed-in admins get direct access for the admin dashboard.
alter table public.blog_categories enable row level security;
alter table public.blog_articles enable row level security;

revoke all on public.blog_categories, public.blog_articles from anon;
revoke all on public.blog_categories, public.blog_articles from authenticated;
grant select, insert, update, delete on public.blog_categories, public.blog_articles to service_role;

grant select, insert, update, delete on public.blog_categories, public.blog_articles to authenticated;

drop policy if exists "blog_categories_admin_all" on public.blog_categories;
create policy "blog_categories_admin_all" on public.blog_categories
  for all to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());

drop policy if exists "blog_articles_admin_all" on public.blog_articles;
create policy "blog_articles_admin_all" on public.blog_articles
  for all to authenticated
  using (public.is_admin_user())
  with check (public.is_admin_user());
