-- ---------------------------------------------------------------------------
-- Template expansion: four new designs (Soleil, Zuri, Nocturne, Celeste).
-- Nocturne and Celeste are exclusive to the Luxury plan. The application also
-- merges code-defined designs automatically, so this migration only records the
-- admin metadata (ordering, featured flags, plan gating) and refreshes the
-- package feature copy. Safe to re-run.
-- ---------------------------------------------------------------------------

insert into public.templates (slug, name, style, base_slug, sort_order, featured, active, package_slugs) values
  ('soleil',   'Soleil',   'Golden Hour',        'soleil',   11, false, true, '[]'::jsonb),
  ('zuri',     'Zuri',     'Bold Contemporary',  'zuri',     12, false, true, '[]'::jsonb),
  ('nocturne', 'Nocturne', 'Cinematic Noir',     'nocturne', 13, true,  true, '["luxury"]'::jsonb),
  ('celeste',  'Celeste',  'Celestial Luxury',   'celeste',  14, true,  true, '["luxury"]'::jsonb)
on conflict (slug) do update set
  name = excluded.name,
  style = excluded.style,
  base_slug = excluded.base_slug,
  sort_order = excluded.sort_order,
  featured = excluded.featured,
  active = excluded.active,
  package_slugs = excluded.package_slugs;

-- Refresh package feature copy to reflect the expanded catalogue.
update public.packages
set features = (
  select jsonb_agg(case when elem = 'All 10 templates' then 'All 12 standard templates' else elem end)
  from jsonb_array_elements_text(features) as elem
)
where slug = 'premium';

update public.packages
set features = features || '["All 14 templates, including exclusive cinematic designs"]'::jsonb
where slug = 'luxury'
  and not (features @> '["All 14 templates, including exclusive cinematic designs"]'::jsonb);