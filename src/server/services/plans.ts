import 'server-only';
import { getMood } from '@/lib/moods';
import { MAX_STOPS, insertStop, retime } from '@/lib/planner';
import { TIME_RE, sortStops, sundownerTime, travelEstimate } from '@/lib/plans';
import { dateKey, formatTime } from '@/lib/time';
import { maybeOne, query, sql, transaction } from '../db';
import { UserError } from '../errors';
import { getEvent } from '../events/service';
import { nearbyPlaces } from '../places/service';

export interface PlanRow {
  id: string;
  user_id: string;
  owner_name: string;
  title: string;
  plan_date: string | null;
  mood: string | null;
  max_leg_minutes: number | null;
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
  locked: boolean;
  stay_minutes: number | null;
  note: string | null;
  event_id: string | null;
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

export async function createPlan(userId: string, input: { title: string; planDate: string | null; mood?: string | null; maxLeg?: number | null }): Promise<string> {
  const [{ n }] = await query<{ n: number }>(sql`select count(*)::int as n from day_plans where user_id = ${userId}`);
  if (n >= 200) throw new UserError('You have a lot of plans already. Delete a few old ones first.');
  const [row] = await query<{ id: string }>(sql`
    insert into day_plans (user_id, title, plan_date, mood, max_leg_minutes)
    values (${userId}, ${input.title}, ${input.planDate}, ${input.mood ?? null}, ${input.maxLeg ?? null})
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

/** A stop as the planner sends it. Names and coordinates of places and events are always read from our own data. */
export interface StopInput {
  id: string;
  time: string | null;
  kind: string | null;
  title: string;
  placeId: string | null;
  eventId: string | null;
  /** Only used for a pin dropped on the map. */
  lat: number | null;
  lng: number | null;
  locked: boolean;
  stay: number | null;
  note: string | null;
}

const IN_SA = (lat: number, lng: number) => lat < -20 && lat > -36 && lng > 15 && lng < 34;

/**
 * Save the whole day in the order given. Sending the full list keeps dragging, swapping and
 * time shifts in one step, so a plan is never half changed.
 */
export async function saveStops(planId: string, userId: string, stops: StopInput[]): Promise<void> {
  await ownPlan(planId, userId);
  if (stops.length > MAX_STOPS) throw new UserError(`A day plan can have up to ${MAX_STOPS} stops.`);
  if (new Set(stops.map((s) => s.id)).size !== stops.length) throw new UserError('That plan didn’t save. Please refresh and try again.');
  if (stops.some((s) => s.time && !TIME_RE.test(s.time))) throw new UserError('Choose a time like 08:30.');
  const ids = stops.map((s) => s.id);
  const placeIds = stops.flatMap((s) => s.placeId ?? []);
  const eventIds = stops.flatMap((s) => s.eventId ?? []);
  const [places, events, kinds] = await Promise.all([
    query<{ id: string; name: string; lat: number; lng: number; category_slug: string }>(sql`
      select id, name, lat, lng, category_slug from places where id = any(${placeIds}::uuid[]) and status = 'published'`),
    query<{ id: string; name: string | null; lat: number | null; lng: number | null; category_slug: string }>(sql`
      select id, venue_name as name, lat, lng, category_slug from events where id = any(${eventIds}::uuid[]) and status in ('published', 'cancelled', 'archived')`),
    query<{ slug: string }>(sql`select slug from categories`),
  ]);
  await transaction(async (t) => {
    await t.query(sql`select id from day_plans where id = ${planId} for update`);
    const before = new Map((await t.query<StopRow & Record<string, unknown>>(sql`select * from day_plan_stops where plan_id = ${planId}`)).map((r) => [r.id, r]));
    await t.query(sql`delete from day_plan_stops where plan_id = ${planId} and not (id = any(${ids}::uuid[]))`);
    for (const [i, s] of stops.entries()) {
      const old = before.get(s.id);
      const place = s.placeId ? places.find((p) => p.id === s.placeId) : undefined;
      const event = s.eventId ? events.find((e) => e.id === s.eventId) : undefined;
      let at: { kind: string | null; placeId: string | null; eventId: string | null; name: string | null; lat: number | null; lng: number | null };
      if (place) at = { kind: place.category_slug, placeId: place.id, eventId: null, name: place.name, lat: place.lat, lng: place.lng };
      else if (event) at = { kind: event.category_slug, placeId: null, eventId: event.id, name: event.name, lat: event.lat, lng: event.lng };
      // The place or event was taken down since: the plan keeps the copy it already had.
      else if (old && (s.placeId ?? null) === old.place_id && (s.eventId ?? null) === old.event_id && (s.placeId || s.eventId))
        at = { kind: old.kind, placeId: old.place_id, eventId: old.event_id, name: old.place_name, lat: old.lat, lng: old.lng };
      else if (s.placeId || s.eventId) throw new UserError('That place isn’t available any more.');
      else {
        if (s.lat != null && s.lng != null && !IN_SA(s.lat, s.lng)) throw new UserError('Choose somewhere in South Africa.');
        const pinned = s.lat != null && s.lng != null;
        at = {
          kind: kinds.some((k) => k.slug === s.kind) ? s.kind : null,
          placeId: null,
          eventId: null,
          // A stop whose place was deleted still has its name; a dropped pin only has its title.
          name: pinned && old && !old.place_id && old.lat === s.lat && old.lng === s.lng ? old.place_name : null,
          lat: pinned ? s.lat : null,
          lng: pinned ? s.lng : null,
        };
      }
      const saved = await t.query(sql`
        insert into day_plan_stops (id, plan_id, position, start_time, kind, title, place_id, event_id, place_name, lat, lng, locked, stay_minutes, note)
        values (${s.id}, ${planId}, ${i}, ${s.time}, ${at.kind}, ${s.title}, ${at.placeId}, ${at.eventId}, ${at.name}, ${at.lat}, ${at.lng}, ${s.locked}, ${s.stay}, ${s.note})
        on conflict (id) do update set
          position = excluded.position, start_time = excluded.start_time, kind = excluded.kind, title = excluded.title,
          place_id = excluded.place_id, event_id = excluded.event_id, place_name = excluded.place_name, lat = excluded.lat, lng = excluded.lng,
          locked = excluded.locked, stay_minutes = excluded.stay_minutes, note = excluded.note
        where day_plan_stops.plan_id = ${planId}
        returning id`);
      if (!saved.length) throw new UserError('That plan didn’t save. Please refresh and try again.');
    }
    await t.query(sql`update day_plans set updated_at = now() where id = ${planId}`);
  });
}

const toInput = (s: StopRow): StopInput => ({
  id: s.id,
  time: s.start_time,
  kind: s.kind,
  title: s.title,
  placeId: s.place_id,
  eventId: s.event_id,
  lat: s.lat,
  lng: s.lng,
  locked: s.locked,
  stay: s.stay_minutes,
  note: s.note,
});

/** "Add to plan" from a place or event page: put it at `index`, or at its own time if it's an event. */
export async function addToPlan(planId: string, userId: string, what: { placeId: string } | { eventId: string }, index: number | null): Promise<void> {
  await ownPlan(planId, userId);
  const plan = (await getPlan(planId))!;
  if (plan.stops.length >= MAX_STOPS) throw new UserError(`A day plan can have up to ${MAX_STOPS} stops.`);
  const base = { id: crypto.randomUUID(), plan_id: planId, position: 0, place_name: null, stay_minutes: null, note: null };
  let stop: StopRow;
  if ('placeId' in what) {
    if (plan.stops.some((s) => s.place_id === what.placeId)) throw new UserError('That place is already in this plan.');
    const p = await maybeOne<{ id: string; name: string; lat: number; lng: number; category_slug: string }>(sql`
      select id, name, lat, lng, category_slug from places where id = ${what.placeId} and status = 'published'`);
    if (!p) throw new UserError('That place isn’t available.');
    stop = { ...base, start_time: null, kind: p.category_slug, title: p.name, place_id: p.id, event_id: null, lat: p.lat, lng: p.lng, locked: false };
  } else {
    if (plan.stops.some((s) => s.event_id === what.eventId)) throw new UserError('That event is already in this plan.');
    const e = await getEvent(what.eventId, null);
    if (!e || e.status !== 'published') throw new UserError('That event isn’t available.');
    const time = eventTime(e, plan.plan_date);
    stop = { ...base, start_time: time, kind: e.category_slug, title: e.title.slice(0, 80), place_id: null, event_id: e.id, lat: e.lat, lng: e.lng, locked: time != null };
  }
  const at = index == null ? plan.stops.length : Math.max(0, Math.min(plan.stops.length, index));
  await saveStops(planId, userId, insertStop(plan.stops, stop, at).map(toInput));
}

/** When an event starts on the plan's day. Null when the organiser gave no time, or it began on an earlier day. */
export function eventTime(e: { starts_at: Date; all_day: boolean; time_tbc: boolean }, day: string | null): string | null {
  if (e.all_day || e.time_tbc || (day && dateKey(e.starts_at) !== day)) return null;
  return formatTime(e.starts_at);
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
  const id = await createPlan(userId, { title: plan.title, planDate: plan.plan_date, mood: plan.mood, maxLeg: plan.max_leg_minutes });
  await transaction(async (t) => {
    await t.query(sql`update day_plans set copied_from = ${plan.id} where id = ${id}`);
    for (const [i, s] of plan.stops.entries()) {
      await t.query(sql`
        insert into day_plan_stops (plan_id, position, start_time, kind, title, place_id, event_id, place_name, lat, lng, locked, stay_minutes, note)
        values (${id}, ${i}, ${s.start_time}, ${s.kind}, ${s.title}, ${s.place_id}, ${s.event_id}, ${s.place_name}, ${s.lat}, ${s.lng}, ${s.locked}, ${s.stay_minutes}, ${s.note})`);
    }
  });
  return id;
}

type FilledPlace = { id: string; name: string; lat: number; lng: number };

/**
 * A real place of one kind near `from`, within `maxLeg` minutes when there is one. The best
 * comes first (picked by our team, saved by people, close by); `shuffle` takes any of the top few.
 */
async function findPlace(
  kind: string,
  from: { lat: number; lng: number },
  opts: { userId: string; maxLeg: number | null; used: Set<string>; shuffle?: boolean; defer?: (task: () => Promise<unknown>) => void },
): Promise<FilledPlace | undefined> {
  try {
    const { places } = await nearbyPlaces({ lat: from.lat, lng: from.lng, categories: [kind], userId: opts.userId, radiusKm: 10, limit: 30, defer: opts.defer });
    const free = places.filter((p) => !opts.used.has(p.id));
    const near = opts.maxLeg == null ? free : free.filter((p) => travelEstimate(from, p)!.minutes <= opts.maxLeg!);
    // Nothing close enough: the nearest one is still better than a gap, and the trip time shows on the plan.
    const pool = near.length ? near : [...free].sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0)).slice(0, 1);
    return opts.shuffle ? pool[Math.floor(Math.random() * Math.min(6, pool.length))] : pool[0];
  } catch (err) {
    console.error('[plans] no places for', kind, (err as Error).message);
    return undefined;
  }
}

/**
 * Fill a day from a mood's template: each stop gets a real place near the one before it
 * (the first near `near`). Where there's no such place nearby, the stop is kept without a
 * place so the person can pick one.
 */
export async function createPlanFromMood(
  userId: string,
  input: { mood: string; planDate: string; near: { lat: number; lng: number }; start?: string | null; maxLeg?: number | null },
  opts: { defer?: (task: () => Promise<unknown>) => void } = {},
): Promise<string> {
  const mood = getMood(input.mood);
  if (!mood) throw new UserError('That idea isn’t available any more.');
  const maxLeg = input.maxLeg ?? null;
  const used = new Set<string>();
  let anchor = input.near;
  const stops: StopRow[] = [];
  for (const [i, s] of mood.plan.stops.entries()) {
    const time = i === 0 && input.start ? input.start : s.time === 'sundowner' ? sundownerTime(input.planDate, input.near.lat, input.near.lng) : s.time;
    const place = await findPlace(s.kind, anchor, { userId, maxLeg, used, defer: opts.defer });
    if (place) {
      used.add(place.id);
      anchor = place;
    }
    stops.push({
      id: crypto.randomUUID(),
      plan_id: '',
      position: i,
      start_time: time,
      kind: s.kind,
      title: s.title,
      place_id: place?.id ?? null,
      event_id: null,
      place_name: place?.name ?? null,
      lat: place?.lat ?? null,
      lng: place?.lng ?? null,
      locked: false,
      stay_minutes: null,
      note: null,
    });
  }
  const id = await createPlan(userId, { title: mood.plan.title, planDate: input.planDate, mood: mood.slug, maxLeg });
  await saveStops(id, userId, retime(stops).map(toInput));
  return id;
}

/** Other real places for every unlocked stop. Locked stops, events, dropped pins and notes stay. */
export async function reshufflePlan(
  planId: string,
  userId: string,
  near: { lat: number; lng: number },
  opts: { defer?: (task: () => Promise<unknown>) => void } = {},
): Promise<void> {
  await ownPlan(planId, userId);
  const plan = (await getPlan(planId))!;
  const used = new Set(plan.stops.flatMap((s) => s.place_id ?? []));
  const changes = (s: StopRow) => !s.locked && !s.event_id && !!s.kind && (!!s.place_id || s.lat == null);
  let anchor = plan.stops.find((s) => s.lat != null && s.lng != null) as { lat: number; lng: number } | undefined ?? near;
  const next: StopRow[] = [];
  for (const s of plan.stops) {
    const place = changes(s) ? await findPlace(s.kind!, anchor, { userId, maxLeg: plan.max_leg_minutes, used, shuffle: true, defer: opts.defer }) : undefined;
    if (place) {
      used.add(place.id);
      next.push({ ...s, title: s.title === s.place_name ? place.name : s.title, place_id: place.id, place_name: place.name, lat: place.lat, lng: place.lng });
    } else next.push(s);
    const here = next[next.length - 1];
    if (here.lat != null && here.lng != null) anchor = { lat: here.lat, lng: here.lng };
  }
  await saveStops(planId, userId, retime(next).map(toInput));
}
