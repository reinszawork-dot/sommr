-- The map planner: lock a stop (reshuffling and time shifts leave it alone), how long
-- you stay, a note for the group, events as stops, and the longest trip between stops.
alter table day_plan_stops add column if not exists locked boolean not null default false;
alter table day_plan_stops add column if not exists stay_minutes int check (stay_minutes between 5 and 720);
alter table day_plan_stops add column if not exists note text check (char_length(note) <= 200);
alter table day_plan_stops add column if not exists event_id uuid references events(id) on delete set null;
alter table day_plans add column if not exists max_leg_minutes int check (max_leg_minutes between 5 and 180);
