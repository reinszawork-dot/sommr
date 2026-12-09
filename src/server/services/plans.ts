import 'server-only';
import { getMood } from '@/lib/moods';
import { TIME_RE, sortStops, sundownerTime } from '@/lib/plans';
import { dateKey } from '@/lib/time';
import { maybeOne, query, sql, transaction } from '../db';
import { UserError } from '../errors';
import { nearbyPlaces } from '../places/service';

export const MAX_STOPS = 12;

export interface PlanRow {
  id: string;
  user_id: string;
  owner_name: string;
  title: string;
  plan_date: string | null;
  mood: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface StopRow {
  id: string;
  plan_id: string;
  position: number;
  start_time: string | null;
  kind: string | null;
  title: string;
  place_id: string | null;
  place_name: string | null;
  lat: number | null;
  lng: number | null;
}

export interface PlanMember {
  user_id: string;
  name: string;
}

export interface Plan extends PlanRow {
  stops: StopRow[];
  members: PlanMember[];
}

const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

export async function getPlan(id: string): Promise<Plan | null> {
  if (!isUuid(id)) return null;
  const plan = await maybeOne<PlanRow & Record<string, unknown>>(sql`
    select p.*, u.display_name as owner_name
    from day_plans p join users u on u.id = p.user_id
    where p.id = ${id}`);
  if (!plan) return null;
  const [stops, members] = await Promise.all([
    query<StopRow & Record<string, unknown>>(sql`select * from day_plan_stops where plan_id = ${id} order by position`),
    query<PlanMember & Record<string, unknown>>(sql`
      select m.user_id, u.display_name as name
      from day_plan_members m join users u on u.id = m.user_id
      where m.plan_id = ${id} order by m.joined_at`),
  ]);
  return { ...plan, stops: sortStops(stops), members };
}

export interface PlanListItem extends PlanRow {
  stop_count: number;
  member_count: number;
  role: 'owner' | 'member';
  summary: { start_time: string | null; title: string; kind: string | null }[];
}

/** Plans someone made, and plans they said "I'm in" to: upcoming first, then the rest. */
export async function listPlans(userId: string): Promise<PlanListItem[]> {
  const today = dateKey();
  const rows = await query<PlanListItem & Record<string, unknown>>(sql`
    select p.*, u.display_name as owner_name,
      case when p.user_id = ${userId} then 'owner' else 'member' end as role,
      (select count(*) from day_plan_stops s where s.plan_id = p.id)::int as stop_count,
      (select count(*) from day_plan_members m where m.plan_id = p.id)::int as member_count,
      coalesce((
        select json_agg(json_build_object('start_time', s.start_time, 'title', s.title, 'kind', s.kind)
                        order by s.start_time nulls last, s.position)
        from day_plan_stops s where s.plan_id = p.id
      ), '[]'::json) as summary
    from day_plans p join users u on u.id = p.user_id
    where p.user_id = ${userId}
       or exists (select 1 from day_plan_members m where m.plan_id = p.id and m.user_id = ${userId})
    order by (p.plan_date is not null and p.plan_date >= ${today}::date) desc,
             case when p.plan_date >= ${today}::date then p.plan_date end asc,
             p.updated_at desc
    limit 100`);
  return rows.map((r) => ({ ...r, summary: typeof r.summary === 'string' ? JSON.parse(r.summary) : r.summary }));
}

async function ownPlan(planId: string, userId: string): Promise<PlanRow> {
  const plan = isUuid(planId)
    ? await maybeOne<PlanRow & Record<string, unknown>>(sql`select p.*, '' as owner_name from day_plans p where p.id = ${planId}`)
    : null;
  if (!plan) throw new UserError('That plan doesn’t exist any more.');
  if (plan.user_id !== userId) throw new UserError('Only the person who made this plan can change it.');
  return plan;
}

const touch = (planId: string) => query(sql`update day_plans set updated_at = now() where id = ${planId}`);

export async function createPlan(userId: string, input: { title: string; planDate: string | null; mood?: string | null }): Promise<string> {
  const [{ n }] = await query<{ n: number }>(sql`select count(*)::int as n from day_plans where user_id = ${userId}`);
  if (n >= 200) throw new UserError('You have a lot of plans already. Delete a few old ones first.');
  const [row] = await query<{ id: string }>(sql`
    insert into day_plans (user_id, title, plan_date, mood)
    values (${userId}, ${input.title}, ${input.planDate}, ${input.mood ?? null})
    returning id`);
  return row.id;
}

export async function updatePlan(planId: string, userId: string, input: { title: string; planDate: string | null }) {
  await ownPlan(planId, userId);
  await query(sql`update day_plans set title = ${input.title}, plan_date = ${input.planDate}, updated_at = now() where id = ${planId}`);
}

export async function deletePlan(planId: string, userId: string) {
  await ownPlan(planId, userId);
  await query(sql`delete from day_plans where id = ${planId}`);
}

export interface StopInput {
  time: string | null;
  kind: string | null;
  title: string;
  placeId: string | null;
}

async function placeSnapshot(placeId: string | null) {
  if (!placeId || !isUuid(placeId)) return null;
  return maybeOne<{ id: string; name: string; lat: number; lng: number; category_slug: string }>(sql`
    select id, name, lat, lng, category_slug from places where id = ${placeId} and status = 'published'`);
}

export async function addStop(planId: string, userId: string, input: StopInput): Promise<string> {
  await ownPlan(planId, userId);
  if (input.time && !TIME_RE.test(input.time)) throw new UserError('Choose a time like 08:30.');
  const place = await placeSnapshot(input.placeId);
  return transaction(async (t) => {
    const [{ n, next }] = await t.query<{ n: number; next: number }>(sql`
      select count(*)::int as n, coalesce(max(position) + 1, 0)::int as next from day_plan_stops where plan_id = ${planId}`);
    if (n >= MAX_STOPS) throw new UserError(`A day plan can have up to ${MAX_STOPS} stops.`);
    const [row] = await t.query<{ id: string }>(sql`
      insert into day_plan_stops (plan_id, position, start_time, kind, title, place_id, place_name, lat, lng)
      values (${planId}, ${next}, ${input.time}, ${place?.category_slug ?? input.kind}, ${input.title},
              ${place?.id ?? null}, ${place?.name ?? null}, ${place?.lat ?? null}, ${place?.lng ?? null})
      returning id`);
    await t.query(sql`update day_plans set updated_at = now() where id = ${planId}`);
    return row.id;
  });
}

export async function updateStop(planId: string, userId: string, stopId: string, input: { time: string | null; title: string }) {
  await ownPlan(planId, userId);
  if (input.time && !TIME_RE.test(input.time)) throw new UserError('Choose a time like 08:30.');
  await query(sql`
    update day_plan_stops set start_time = ${input.time}, title = ${input.title}
    where id = ${stopId} and plan_id = ${planId}`);
  await touch(planId);
}

export async function removeStop(planId: string, userId: string, stopId: string) {
  await ownPlan(planId, userId);
  await query(sql`delete from day_plan_stops where id = ${stopId} and plan_id = ${planId}`);
  await touch(planId);
}

export async function joinPlan(planId: string, userId: string, on: boolean) {
  const plan = isUuid(planId) ? await maybeOne<{ user_id: string }>(sql`select user_id from day_plans where id = ${planId}`) : null;
  if (!plan) throw new UserError('That plan doesn’t exist any more.');
  if (plan.user_id === userId) return;
  if (on) await query(sql`insert into day_plan_members (plan_id, user_id) values (${planId}, ${userId}) on conflict do nothing`);
  else await query(sql`delete from day_plan_members where plan_id = ${planId} and user_id = ${userId}`);
}

/** A copy of someone's plan in your own plans, keeping the same stops and times. */
export async function copyPlan(planId: string, userId: string): Promise<string> {
  const plan = await getPlan(planId);
  if (!plan) throw new UserError('That plan doesn’t exist any more.');
  const id = await createPlan(userId, { title: plan.title, planDate: plan.plan_date, mood: plan.mood });
  await transaction(async (t) => {
    await t.query(sql`update day_plans set copied_from = ${plan.id} where id = ${id}`);
    for (const [i, s] of plan.stops.entries()) {
      await t.query(sql`
        insert into day_plan_stops (plan_id, position, start_time, kind, title, place_id, place_name, lat, lng)
        values (${id}, ${i}, ${s.start_time}, ${s.kind}, ${s.title}, ${s.place_id}, ${s.place_name}, ${s.lat}, ${s.lng})`);
    }
  });
  return id;
}

/**
 * Start a plan from a mood's template. Each stop is filled with the best real place of
 * that kind near the previous stop (the first near `near`). Where there's no such place
 * nearby, the stop is kept without a place so the person can pick one.
 */
export async function createPlanFromMood(
  userId: string,
  input: { mood: string; planDate: string; near: { lat: number; lng: number } },
  opts: { defer?: (task: () => Promise<unknown>) => void } = {},
): Promise<string> {
  const mood = getMood(input.mood);
  if (!mood) throw new UserError('That idea isn’t available any more.');
  const id = await createPlan(userId, { title: mood.plan.title, planDate: input.planDate, mood: mood.slug });
  let anchor = input.near;
  const used = new Set<string>();
  for (const [i, s] of mood.plan.stops.entries()) {
    const time = s.time === 'sundowner' ? sundownerTime(input.planDate, input.near.lat, input.near.lng) : s.time;
    let place: { id: string; name: string; lat: number; lng: number } | undefined;
    try {
      const { places } = await nearbyPlaces({ lat: anchor.lat, lng: anchor.lng, categories: [s.kind], userId, radiusKm: 10, limit: 6, defer: opts.defer });
      place = places.find((p) => !used.has(p.id));
    } catch {
      place = undefined;
    }
    if (place) {
      used.add(place.id);
      anchor = { lat: place.lat, lng: place.lng };
    }
    await query(sql`
      insert into day_plan_stops (plan_id, position, start_time, kind, title, place_id, place_name, lat, lng)
      values (${id}, ${i}, ${time}, ${s.kind}, ${s.title}, ${place?.id ?? null}, ${place?.name ?? null}, ${place?.lat ?? null}, ${place?.lng ?? null})`);
  }
  return id;
}

/** Attach (or change) the place for a stop that came from a template without one. */
export async function setStopPlace(planId: string, userId: string, stopId: string, placeId: string) {
  await ownPlan(planId, userId);
  const place = await placeSnapshot(placeId);
  if (!place) throw new UserError('That place isn’t available.');
  await query(sql`
    update day_plan_stops
    set place_id = ${place.id}, place_name = ${place.name}, lat = ${place.lat}, lng = ${place.lng}, kind = ${place.category_slug}
    where id = ${stopId} and plan_id = ${planId}`);
  await touch(planId);
}
