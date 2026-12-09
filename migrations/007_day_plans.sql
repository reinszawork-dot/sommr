-- Summer colours for the map dots (B5 palette), a Bars & beer kind of place,
-- and day plans: timed stops people build, see on the map and share.

-- Recolour and rename place kinds. Each update only applies while the row still has
-- its original value, so changes an admin made in Admin -> Categories are kept.
update categories set color = '#2f7de1' where slug = 'beaches' and color = '#4f86b8';
update categories set color = '#d63a3f' where slug = 'restaurants' and color = '#c0613a';
update categories set color = '#ff7a1a' where slug = 'braai' and color = '#a34e2c';
update categories set color = '#ffd23f' where slug = 'coffee' and color = '#7e5f45';
update categories set color = '#8bc34a' where slug = 'markets' and color = '#7f8a3a';
update categories set color = '#000000' where slug = 'festivals' and color = '#95577f';
update categories set color = '#ff5c8a' where slug = 'scenic' and color = '#3f8580';
update categories set label = 'Views & sundowners', description = 'Viewpoints and waterfalls: good for sundowners.', icon = 'sunset'
  where slug = 'scenic' and label = 'Scenic spots';
update categories set color = '#12a594' where slug = 'outdoors' and color = '#5b864a';
update categories set color = '#1f3a8a' where slug = 'entertainment' and color = '#6660a3';
update categories set color = '#8a5a44' where slug = 'museums' and color = '#8a5a44';
update categories set color = '#6b8e23' where slug = 'animals' and color = '#5f8a3a';
update categories set color = '#5ab0ff' where slug = 'swimming' and color = '#3a8fb7';
update categories set color = '#b0306a' where slug = 'wine' and color = '#8e2f4f';
update categories set label = 'Wine farms & breweries' where slug = 'wine' and label = 'Wine & craft beer';
update categories set color = '#00b8d9' where slug = 'fun' and color = '#7b4fc4';
update categories set label = 'Kids & fun' where slug = 'fun' and label = 'Fun & games';
update categories set color = '#0b6e63' where slug = 'hiking' and color = '#4f6f52';
update categories set color = '#c2410c' where slug = 'sights' and color = '#b5643c';
update categories set color = '#e0a800' where slug = 'activities' and color = '#c48a2c';

insert into categories (slug, kind, label, description, icon, color, osm_filters, sort)
values ('bars', 'place', 'Bars & beer', 'Bars, pubs and beer gardens.', 'beer', '#7c5cff',
        '{amenity=bar,amenity=pub,amenity=biergarten}',
        coalesce((select sort from categories where slug = 'coffee'), 3))
on conflict (slug) do nothing;

-- ───────────────────────────── Day plans ─────────────────────────────
create table day_plans (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users (id) on delete cascade,
  title       text not null,
  plan_date   date,
  mood        text,                         -- the mood it started from, e.g. 'sundowners'
  copied_from uuid references day_plans (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index day_plans_user_idx on day_plans (user_id, updated_at desc);

create table day_plan_stops (
  id          uuid primary key default gen_random_uuid(),
  plan_id     uuid not null references day_plans (id) on delete cascade,
  position    integer not null,
  start_time  text check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  kind        text,                         -- a place category slug, for the colour and icon
  title       text not null,
  place_id    uuid references places (id) on delete set null,
  -- Copied from the place when it's added, so the plan still reads well if the place changes.
  place_name  text,
  lat         double precision,
  lng         double precision,
  created_at  timestamptz not null default now()
);
create index day_plan_stops_plan_idx on day_plan_stops (plan_id, position);

-- Friends who tapped "I'm in" on a shared plan.
create table day_plan_members (
  plan_id    uuid not null references day_plans (id) on delete cascade,
  user_id    uuid not null references users (id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (plan_id, user_id)
);
create index day_plan_members_user_idx on day_plan_members (user_id);
