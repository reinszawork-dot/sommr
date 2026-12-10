-- Campsites and caravan parks: a big part of SA summer holidays, missing as their own map category.
insert into categories (slug, kind, label, description, icon, color, osm_filters, sort) values
  ('camping', 'place', 'Camping & caravan parks', 'Campsites, caravan parks and glamping for summer holidays.', 'tent', '#6b7f3a', '{tourism=camp_site,tourism=caravan_site}', 48)
on conflict (slug) do nothing;
