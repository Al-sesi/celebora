-- ---------------------------------------------------------------------------
-- Package copy refresh: the catalogue now ships 29 designs (11 classic,
-- 11 premium, 7 luxury), so the feature bullets stop quoting counts that go
-- stale with every new design. Safe to re-run.
-- ---------------------------------------------------------------------------

update public.packages
set features = (
  select jsonb_agg(
    case
      when elem = 'All 12 standard templates' then 'Every classic and premium design'
      when elem = 'All 14 templates, including exclusive cinematic designs' then 'Every design, including the luxury collection'
      else elem
    end
  )
  from jsonb_array_elements_text(features) as elem
)
where slug in ('premium', 'luxury');
