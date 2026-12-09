-- First-party, cookie-free usage statistics for the admin Insights page.
-- Visitors are counted with a hash of (daily random salt + IP + browser). The salt is
-- thrown away after two days, so a hash can never be turned back into an IP address
-- or linked across days. No IP address, full URL or browser string is ever stored.
create table analytics_salts (
  day         date primary key,
  salt        text not null,
  created_at  timestamptz not null default now()
);

create table analytics_events (
  id          bigserial primary key,
  name        text not null check (name in ('page_view', 'event_save', 'ticket_click', 'share', 'calendar_add', 'directions_click')),
  path        text not null,
  event_id    uuid references events (id) on delete cascade,
  visitor     text not null,
  -- Set only for signed-in members (to count weekly active members); removed with the account.
  user_id     uuid references users (id) on delete cascade,
  referrer    text,
  device      text check (device in ('mobile', 'tablet', 'desktop')),
  created_at  timestamptz not null default now()
);
create index analytics_events_time_idx on analytics_events (created_at);
create index analytics_events_name_time_idx on analytics_events (name, created_at);
create index analytics_events_event_idx on analytics_events (event_id, name) where event_id is not null;
create index analytics_events_user_idx on analytics_events (user_id, created_at) where user_id is not null;
