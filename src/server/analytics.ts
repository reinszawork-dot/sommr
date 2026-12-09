import 'server-only';
import { randomBytes } from 'node:crypto';
import { headers } from 'next/headers';
import { addDays, dateKey, saMidnight } from '@/lib/time';
import { deviceOf, isBot, isIgnoredPath, referrerHost, type AnalyticsEvent } from '@/lib/analytics';
import { clientIp, sha256 } from './auth';
import { maybeOne, query, sql } from './db';

/**
 * First-party, cookie-free usage statistics (POPIA-friendly).
 *
 * A visitor is identified only by sha256(daily random salt + IP + browser string).
 * The salt is deleted after two days, so the hash can't be reversed or linked across
 * days, and the IP address and browser string are never stored. Signed-in members'
 * events carry their user id (to count weekly active members); those rows are deleted
 * with the account. Admins and bots are not counted.
 */

let saltCache: { day: string; salt: string } | null = null;

async function dailySalt(day: string): Promise<string> {
  if (saltCache?.day === day) return saltCache.salt;
  let row = await maybeOne<{ salt: string }>(sql`select salt from analytics_salts where day = ${day}`);
  if (!row) {
    await query(sql`insert into analytics_salts (day, salt) values (${day}, ${randomBytes(24).toString('hex')}) on conflict do nothing`);
    await query(sql`delete from analytics_salts where day < ${addDays(day, -1)}`);
    row = await maybeOne<{ salt: string }>(sql`select salt from analytics_salts where day = ${day}`);
  }
  saltCache = { day, salt: row!.salt };
  return row!.salt;
}

export interface RecordInput {
  name: AnalyticsEvent;
  path: string;
  eventId?: string | null;
  referrer?: string | null;
  user?: { id: string; role: string } | null;
}

/** Store one usage event for the current request. Never throws. */
export async function recordEvent(input: RecordInput): Promise<void> {
  try {
    if (input.user?.role === 'admin' || isIgnoredPath(input.path)) return;
    const h = await headers();
    const ua = h.get('user-agent') ?? '';
    if (isBot(ua)) return;
    const day = dateKey();
    const visitor = sha256(`${await dailySalt(day)}|${await clientIp()}|${ua}`).slice(0, 32);
    const ref = referrerHost(input.referrer, h.get('host'));
    await query(sql`
      insert into analytics_events (name, path, event_id, visitor, user_id, referrer, device)
      values (
        ${input.name}, ${input.path},
        ${input.eventId ? sql`(select id from events where id = ${input.eventId})` : null},
        ${visitor}, ${input.user?.id ?? null}, ${ref}, ${deviceOf(ua)}
      )`);
  } catch (err) {
    console.error('[analytics]', (err as Error).message);
  }
}

/** Keep statistics for about 13 months, so a season can be compared with the last one. */
export async function pruneAnalytics(): Promise<void> {
  await query(sql`delete from analytics_events where created_at < now() - interval '400 days'`);
  await query(sql`delete from analytics_salts where day < ${addDays(dateKey(), -1)}`);
}

// ───────────────────────────── Insights (admin) ─────────────────────────────

// South African calendar day of a timestamp, independent of the database's time zone.
const SA_DAY = sql`((created_at at time zone 'UTC') + interval '2 hours')::date`;

export interface Insights {
  days: number;
  daily: { day: string; visitors: number; views: number; signups: number }[];
  totals: { visitors: number; views: number; members: number; signups: number; onboarded: number; ticketClicks: number; saves: number; shares: number };
  weeklyActive: { week: string; members: number }[];
  activeThisWeek: number;
  topEvents: { id: string; title: string; starts_at: Date; views: number; saves: number; ticket_clicks: number; shares: number }[];
  topPages: { path: string; views: number; visitors: number }[];
  referrers: { host: string; visitors: number }[];
  devices: { device: string; visitors: number }[];
  firstRecorded: Date | null;
}

export async function getInsights(days: number): Promise<Insights> {
  const today = dateKey();
  const startKey = addDays(today, -(days - 1));
  const since = saMidnight(startKey);

  const [dailyRows, signupRows, totals, weekly, active, topEvents, topPages, referrers, devices, first] = await Promise.all([
    query<{ day: string; visitors: number; views: number }>(sql`
      select ${SA_DAY}::text as day, count(distinct visitor)::int as visitors, count(*)::int as views
      from analytics_events where name = 'page_view' and created_at >= ${since}
      group by 1 order by 1`),
    query<{ day: string; n: number }>(sql`
      select ${SA_DAY}::text as day, count(*)::int as n from users where created_at >= ${since} and role <> 'admin' group by 1`),
    maybeOne<Insights['totals']>(sql`
      select
        (select count(*) from analytics_events where name = 'page_view' and created_at >= ${since})::int as views,
        (select count(distinct user_id) from analytics_events where user_id is not null and created_at >= ${since})::int as members,
        (select count(*) from users where created_at >= ${since} and role <> 'admin')::int as signups,
        (select count(*) from users where created_at >= ${since} and role <> 'admin' and onboarded_at is not null)::int as onboarded,
        (select count(*) from analytics_events where name = 'ticket_click' and created_at >= ${since})::int as "ticketClicks",
        (select count(*) from analytics_events where name = 'event_save' and created_at >= ${since})::int as saves,
        (select count(*) from analytics_events where name = 'share' and created_at >= ${since})::int as shares`),
    query<{ week: string; members: number }>(sql`
      select date_trunc('week', ${SA_DAY})::date::text as week, count(distinct user_id)::int as members
      from analytics_events
      where user_id is not null and created_at >= ${saMidnight(addDays(today, -7 * 8))}
      group by 1 order by 1`),
    maybeOne<{ n: number }>(sql`
      select count(distinct user_id)::int as n from analytics_events
      where user_id is not null and created_at >= now() - interval '7 days'`),
    query<Insights['topEvents'][number]>(sql`
      select e.id, e.title, e.starts_at,
        count(*) filter (where a.name = 'page_view')::int as views,
        count(*) filter (where a.name = 'event_save')::int as saves,
        count(*) filter (where a.name = 'ticket_click')::int as ticket_clicks,
        count(*) filter (where a.name = 'share')::int as shares
      from analytics_events a join events e on e.id = a.event_id
      where a.created_at >= ${since}
      group by e.id, e.title, e.starts_at
      order by ticket_clicks desc, views desc, saves desc
      limit 10`),
    query<{ path: string; views: number; visitors: number }>(sql`
      select regexp_replace(path, '^/(events|places|my-summer/memories)/[^/]+$', '/\\1/…') as path,
        count(*)::int as views, count(distinct visitor)::int as visitors
      from analytics_events where name = 'page_view' and created_at >= ${since}
      group by 1 order by views desc limit 8`),
    query<{ host: string; visitors: number }>(sql`
      select coalesce(referrer, 'Direct or app') as host, count(distinct visitor)::int as visitors
      from analytics_events where name = 'page_view' and created_at >= ${since}
      group by 1 order by visitors desc limit 8`),
    query<{ device: string; visitors: number }>(sql`
      select coalesce(device, 'desktop') as device, count(distinct visitor)::int as visitors
      from analytics_events where name = 'page_view' and created_at >= ${since}
      group by 1 order by visitors desc`),
    maybeOne<{ at: Date | null }>(sql`select min(created_at) as at from analytics_events`),
  ]);

  const byDay = new Map(dailyRows.map((r) => [r.day, r]));
  const signupsByDay = new Map(signupRows.map((r) => [r.day, r.n]));
  const daily = Array.from({ length: days }, (_, i) => {
    const day = addDays(startKey, i);
    return { day, visitors: byDay.get(day)?.visitors ?? 0, views: byDay.get(day)?.views ?? 0, signups: signupsByDay.get(day) ?? 0 };
  });

  // Fill the last eight Monday-start weeks so quiet weeks show as zero.
  const weekMap = new Map(weekly.map((w) => [w.week, w.members]));
  const todayDate = saMidnight(today);
  const mondayOffset = (new Date(todayDate.getTime() + 2 * 3_600_000).getUTCDay() + 6) % 7;
  const thisMonday = addDays(today, -mondayOffset);
  const weeklyActive = Array.from({ length: 8 }, (_, i) => {
    const week = addDays(thisMonday, -7 * (7 - i));
    return { week, members: weekMap.get(week) ?? 0 };
  });

  return {
    days,
    daily,
    totals: { ...(totals as Insights['totals']), visitors: daily.reduce((s, d) => s + d.visitors, 0) },
    weeklyActive,
    activeThisWeek: active?.n ?? 0,
    topEvents,
    topPages,
    referrers,
    devices,
    firstRecorded: first?.at ?? null,
  };
}
