/**
 * Cookie-free statistics: the shared helpers, the collector's storage rules and the
 * admin Insights queries, against a temporary embedded database.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanPath, deviceOf, eventIdFromPath, isBot, isIgnoredPath, referrerHost } from '@/lib/analytics';

const dir = mkdtempSync(join(tmpdir(), 'sommr-analytics-'));
process.env.PGLITE_DIR = dir;
delete process.env.DATABASE_URL;

const UA_PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const UA_DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const request = { ip: '196.25.1.1', ua: UA_PHONE };
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ 'user-agent': request.ua, 'x-forwarded-for': request.ip, host: 'somer.co.za' }),
  cookies: async () => ({ get: () => undefined }),
}));

describe('analytics helpers', () => {
  it('keeps only the path', () => {
    expect(cleanPath('/reset-password?token=secret#x')).toBe('/reset-password');
    expect(cleanPath('/whats-on/')).toBe('/whats-on');
    expect(cleanPath('https://evil.example/')).toBeNull();
    expect(cleanPath('//evil.example')).toBeNull();
  });
  it('finds event ids and ignored paths', () => {
    expect(eventIdFromPath('/events/0f8fad5b-d9cb-469f-a165-70867728950e')).toBe('0f8fad5b-d9cb-469f-a165-70867728950e');
    expect(eventIdFromPath('/events/abc')).toBeNull();
    expect(isIgnoredPath('/admin/insights')).toBe(true);
    expect(isIgnoredPath('/administrator')).toBe(false);
  });
  it('classifies browsers and referrers', () => {
    expect(isBot('Googlebot/2.1 (+http://www.google.com/bot.html)')).toBe(true);
    expect(isBot(UA_PHONE)).toBe(false);
    expect(deviceOf(UA_PHONE)).toBe('mobile');
    expect(deviceOf(UA_DESKTOP)).toBe('desktop');
    expect(referrerHost('https://l.instagram.com/?u=x', 'somer.co.za')).toBe('instagram.com');
    expect(referrerHost('https://www.somer.co.za/whats-on', 'somer.co.za')).toBeNull();
    expect(referrerHost('not a url', 'somer.co.za')).toBeNull();
  });
});

describe('recording and insights', () => {
  let db: typeof import('@/server/db');
  let analytics: typeof import('@/server/analytics');
  let member: { id: string; role: string };
  let eventId: string;

  beforeAll(async () => {
    db = await import('@/server/db');
    analytics = await import('@/server/analytics');
    await db.getDb();
    const u = await db.one<{ id: string }>(db.sql`
      insert into users (email, password_hash, display_name, onboarded_at) values ('member@example.com', 'x', 'Member', now()) returning id`);
    member = { id: u.id, role: 'user' };
    await db.query(db.sql`insert into users (email, password_hash, display_name) values ('new@example.com', 'x', 'New')`);
    const e = await db.one<{ id: string }>(db.sql`
      insert into events (source, title, starts_at, status, category_slug) values ('admin', 'Test braai', now() + interval '2 days', 'published', 'other') returning id`);
    eventId = e.id;
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it('stores no IP address and counts one visitor per browser per day', async () => {
    await analytics.recordEvent({ name: 'page_view', path: '/', referrer: 'https://www.instagram.com/somer' });
    await analytics.recordEvent({ name: 'page_view', path: `/events/${eventId}`, eventId });
    await analytics.recordEvent({ name: 'ticket_click', path: `/events/${eventId}`, eventId });
    request.ip = '102.0.0.9';
    request.ua = UA_DESKTOP;
    await analytics.recordEvent({ name: 'page_view', path: `/events/${eventId}`, eventId, user: member });
    await analytics.recordEvent({ name: 'event_save', path: `/events/${eventId}`, eventId, user: member });
    // Not counted: admins, bots, the admin area.
    await analytics.recordEvent({ name: 'page_view', path: '/', user: { id: member.id, role: 'admin' } });
    await analytics.recordEvent({ name: 'page_view', path: '/admin' });
    request.ua = 'Googlebot/2.1 (+http://www.google.com/bot.html)';
    await analytics.recordEvent({ name: 'page_view', path: '/' });

    const rows = await db.query<{ visitor: string; referrer: string | null }>(db.sql`select visitor, referrer from analytics_events`);
    expect(rows).toHaveLength(5);
    expect(new Set(rows.map((r) => r.visitor)).size).toBe(2);
    expect(JSON.stringify(rows)).not.toContain('196.25');
    expect(rows.filter((r) => r.referrer)).toEqual([expect.objectContaining({ referrer: 'instagram.com' })]);
  });

  it('builds the Insights numbers', async () => {
    const ins = await analytics.getInsights(7);
    expect(ins.daily).toHaveLength(7);
    expect(ins.daily.at(-1)!.visitors).toBe(2);
    expect(ins.totals).toMatchObject({ visitors: 2, views: 3, signups: 2, onboarded: 1, ticketClicks: 1, saves: 1, members: 1 });
    expect(ins.activeThisWeek).toBe(1);
    expect(ins.weeklyActive).toHaveLength(8);
    expect(ins.weeklyActive.at(-1)!.members).toBe(1);
    expect(ins.topEvents[0]).toMatchObject({ id: eventId, views: 2, ticket_clicks: 1, saves: 1 });
    expect(ins.topPages[0]).toMatchObject({ path: '/events/…', views: 2 });
  });

  it('removes a member’s statistics with their account', async () => {
    await db.query(db.sql`delete from users where id = ${member.id}`);
    const [{ n }] = await db.query<{ n: number }>(db.sql`select count(*)::int as n from analytics_events where user_id is not null`);
    expect(n).toBe(0);
  });
});
