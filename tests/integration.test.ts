/**
 * Integration tests against a real (embedded) PostgreSQL: the full schema is
 * migrated into a temporary PGlite database. Event fixtures are synthetic.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ImportedEvent } from '@/server/events/types';
import { dateKey, saMidnight } from '@/lib/time';

const dir = mkdtempSync(join(tmpdir(), 'sommr-test-'));
process.env.PGLITE_DIR = dir;
delete process.env.DATABASE_URL;
process.env.AGENT_SECRET = 'test-agent-secret';

type Db = typeof import('@/server/db');
let db: Db;
let importer: typeof import('@/server/events/importer');
let events: typeof import('@/server/events/service');
let challenges: typeof import('@/server/services/challenges');
let auth: typeof import('@/server/auth');
let sourceId: string;
let userId: string;

const NOW = Date.now();
const future = (days: number) => new Date(Math.floor((NOW + days * 86_400_000) / 60_000) * 60_000);
const ev = (id: string, patch: Partial<ImportedEvent> = {}): ImportedEvent => ({
  sourceId: id,
  title: `Test event ${id}`,
  startsAt: future(3),
  venueName: 'Test Venue',
  lat: -33.92,
  lng: 18.42,
  priceMin: 100,
  priceMax: 200,
  categoryHints: ['Music'],
  ...patch,
});

beforeAll(async () => {
  db = await import('@/server/db');
  importer = await import('@/server/events/importer');
  events = await import('@/server/events/service');
  challenges = await import('@/server/services/challenges');
  auth = await import('@/server/auth');
  await db.getDb(); // migrates and seeds
  const s = await db.one<{ id: string }>(db.sql`insert into event_sources (kind, name, url, city_slug) values ('ical', 'Test feed', 'https://example.com/test.ics', 'cape-town') returning id`);
  sourceId = s.id;
  const u = await db.one<{ id: string }>(db.sql`
    insert into users (email, password_hash, display_name, city_slug, interests, onboarded_at)
    values ('inland@example.com', 'x', 'Test', 'johannesburg', '{food,music}', now()) returning id`);
  userId = u.id;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('database setup', () => {
  it('seeds categories and challenges', async () => {
    const [{ n }] = await db.query<{ n: number }>(db.sql`select count(*)::int as n from challenges`);
    expect(n).toBeGreaterThan(40);
  });
});

describe('event import pipeline', () => {
  const source = () => ({ id: sourceId, kind: 'ical' as const, city_slug: 'cape-town', default_category: null });
  const cats = () => [{ slug: 'music', keywords: ['concert'] }, { slug: 'festival', keywords: ['festival'] }, { slug: 'other', keywords: [] }];

  it('creates, then leaves unchanged events alone', async () => {
    const first = await importer.storeEvents(source(), { events: [ev('a'), ev('b'), ev('past', { startsAt: new Date(Date.now() - 3 * 86_400_000) })], complete: true }, cats());
    expect(first).toMatchObject({ created: 2, skipped: 1 });
    const again = await importer.storeEvents(source(), { events: [ev('a'), ev('b')], complete: true }, cats());
    expect(again).toMatchObject({ created: 0, unchanged: 2, removed: 0 });
  });

  it('updates changed events but keeps admin corrections', async () => {
    await db.query(db.sql`update events set title = 'Corrected title', locked_fields = '{title}' where source_id = 'a'`);
    const r = await importer.storeEvents(source(), { events: [ev('a', { title: 'Provider title', priceMin: 120 }), ev('b')], complete: true }, cats());
    expect(r.updated).toBe(1);
    const a = await db.one<{ title: string; price_min: number }>(db.sql`select title, price_min from events where source_id = 'a'`);
    expect(a).toEqual({ title: 'Corrected title', price_min: 120 });
  });

  it('archives events that disappear from a complete feed, and flags cancellations', async () => {
    const r = await importer.storeEvents(source(), { events: [ev('a', { cancelled: true })], complete: true }, cats());
    expect(r.removed).toBe(1);
    const rows = await db.query<{ source_id: string; status: string }>(db.sql`select source_id, status from events where source_ref = ${sourceId} order by source_id`);
    expect(rows).toEqual([
      { source_id: 'a', status: 'cancelled' },
      { source_id: 'b', status: 'archived' },
    ]);
  });

  it('never lists events that have finished, even before archiving runs', async () => {
    await db.query(db.sql`
      insert into events (source, title, category_slug, starts_at, city_slug, status)
      values ('admin', 'Finished test event', 'music', now() - interval '10 hours', 'cape-town', 'published'),
             ('admin', 'Upcoming test event', 'music', now() + interval '2 days', 'cape-town', 'published'),
             ('admin', 'Free test picnic', 'outdoor', now() + interval '3 days', 'cape-town', 'published')`);
    await db.query(db.sql`update events set is_free = true where title = 'Free test picnic'`);
    const list = await events.listEvents({ city: 'cape-town', when: 'all' }, null);
    const titles = list.map((e) => e.title);
    expect(titles).toContain('Upcoming test event');
    expect(titles).not.toContain('Finished test event');
    const free = await events.listEvents({ city: 'cape-town', when: 'all', price: 'free' }, null);
    expect(free.map((e) => e.title)).toEqual(['Free test picnic']);
    const music = await events.listEvents({ city: 'cape-town', when: 'all', categories: ['music'] }, null);
    expect(music.every((e) => e.category_slug === 'music')).toBe(true);
    expect(await importer.archiveExpired()).toBeGreaterThanOrEqual(1);
  });

  it('keeps long events listed until their last day, and drops ones whose end has passed', async () => {
    await db.query(db.sql`
      insert into events (source, title, category_slug, starts_at, ends_at, city_slug, status)
      values ('admin', 'Season still running', 'music', now() - interval '10 days', now() + interval '10 days', 'cape-town', 'published'),
             ('admin', 'Season already over', 'music', now() - interval '20 days', now() - interval '1 hour', 'cape-town', 'published'),
             ('admin', 'Bad end before start', 'music', now() - interval '3 days', now() - interval '4 days', 'cape-town', 'published')`);
    const titles = (await events.listEvents({ city: 'cape-town', when: 'all' }, null)).map((e) => e.title);
    expect(titles).toContain('Season still running');
    expect(titles).not.toContain('Season already over');
    expect(titles).not.toContain('Bad end before start');
  });

  it('keeps an all-day event with no end time listed for the whole day', async () => {
    // Starts at today's midnight (South African time): the old six-hour rule hid it from 06:00.
    await db.query(db.sql`
      insert into events (source, title, category_slug, starts_at, all_day, city_slug, status)
      values ('admin', 'All-day market today', 'music', ${saMidnight(dateKey())}, true, 'cape-town', 'published')`);
    const titles = (await events.listEvents({ city: 'cape-town', when: 'all' }, null)).map((e) => e.title);
    expect(titles).toContain('All-day market today');
  });
});

describe('challenges', () => {
  const user = () => ({
    id: userId, email: 'inland@example.com', displayName: 'Test', role: 'user' as const, citySlug: 'johannesburg', homeLat: null, homeLng: null,
    locationMode: 'city' as const, interests: ['food', 'music'], onboarded: true, createdAt: new Date(),
  });

  it('assigns a stable daily challenge that suits an inland city', async () => {
    const a = await challenges.getCurrentChallenge(user(), 'daily');
    const b = await challenges.getCurrentChallenge(user(), 'daily');
    expect(a!.id).toBe(b!.id);
    expect(a!.challenge.coastal_only).toBe(false);
  });

  it('swaps a limited number of times and awards points once', async () => {
    const before = await challenges.getCurrentChallenge(user(), 'daily');
    const swapped = await challenges.swapChallenge(user(), 'daily');
    expect(swapped!.challenge.id).not.toBe(before!.challenge.id);
    await challenges.swapChallenge(user(), 'daily');
    await expect(challenges.swapChallenge(user(), 'daily')).rejects.toThrow(/swaps/);
    const current = await challenges.getCurrentChallenge(user(), 'daily');
    const r1 = await challenges.completeChallenge(user(), current!.id, 'Loved it');
    const r2 = await challenges.completeChallenge(user(), current!.id, null);
    expect(r1.points).toBe(current!.challenge.points);
    expect(r2.already).toBe(true);
    expect(await challenges.totalPoints(userId)).toBe(current!.challenge.points);
    expect(r1.earned.map((e) => e.slug)).toContain('first-step');
  });

  it('never picks coastal challenges inland', () => {
    const pool = [
      { id: '1', coastal_only: true, months: [], interests: [], active: true, featured: false, cost: 'free' },
      { id: '2', coastal_only: false, months: [12], interests: [], active: true, featured: false, cost: 'free' },
      { id: '3', coastal_only: false, months: [], interests: ['food'], active: true, featured: false, cost: 'low' },
    ] as unknown as import('@/server/services/challenges').Challenge[];
    for (let i = 0; i < 25; i++) {
      const c = challenges.pickChallenge(pool, { interests: ['food'], coastal: false, month: 11, recentIds: new Set(), seed: `s${i}` });
      expect(c!.id).toBe('3');
    }
  });

  it('computes streaks', () => {
    expect(challenges.computeStreaks(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05'], '2026-12-05')).toEqual({ current: 1, best: 3 });
    expect(challenges.computeStreaks(['2026-12-03', '2026-12-04'], '2026-12-05')).toEqual({ current: 2, best: 2 });
    expect(challenges.computeStreaks(['2026-12-01'], '2026-12-05')).toEqual({ current: 0, best: 1 });
  });
});

describe('security', () => {
  it('hashes passwords with scrypt and verifies them', async () => {
    const h = await auth.hashPassword('correct horse battery');
    expect(h).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(await auth.verifyPassword('correct horse battery', h)).toBe(true);
    expect(await auth.verifyPassword('wrong', h)).toBe(false);
    expect(await auth.hashPassword('correct horse battery')).not.toBe(h); // salted
  });

  it('refuses to fetch private or local addresses', async () => {
    const { safeFetchText } = await import('@/server/safe-fetch');
    for (const url of ['http://127.0.0.1/', 'http://localhost:3000/', 'http://10.0.0.5/feed.ics', 'http://169.254.169.254/latest/meta-data', 'file:///etc/passwd', 'http://[::1]/']) {
      await expect(safeFetchText(url)).rejects.toThrow(/reachable|Only http/);
    }
  });

  it('limits repeated attempts', async () => {
    for (let i = 0; i < 3; i++) expect(await auth.rateLimit('test:bucket', 3, 60)).toBe(true);
    expect(await auth.rateLimit('test:bucket', 3, 60)).toBe(false);
  });
});

describe('agent inbox', () => {
  const call = async (method: 'GET' | 'POST', body?: unknown, secret = 'test-agent-secret') => {
    const route = await import('@/app/api/agent/route');
    const req = new Request('http://test/api/agent', {
      method,
      headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const res = await route[method](req);
    return { status: res.status, body: await res.json() };
  };

  it('rejects a wrong secret', async () => {
    expect((await call('GET', undefined, 'nope')).status).toBe(401);
  });

  it('files events as pending and skips duplicates', async () => {
    const { body: meta } = await call('GET');
    const event = {
      kind: 'event', title: 'Agent test festival', starts_at: future(10).toISOString(), venue_name: 'Union Buildings',
      city_slug: 'pretoria', category_slug: meta.eventCategories[0].slug, source_url: 'https://example.com/fest',
    };
    expect(await call('POST', event)).toMatchObject({ status: 201, body: { status: 'pending' } });
    expect((await call('POST', event)).body.status).toBe('duplicate');
    const row = await db.one<{ status: string; review_note: string }>(db.sql`select status, review_note from events where title = 'Agent test festival'`);
    expect(row).toMatchObject({ status: 'pending', review_note: 'Found by agent. Source: https://example.com/fest' });
  });

  it('approve-all publishes agent events and pinned places, keeps unpinnable places pending', async () => {
    const { publishAgentFinds } = await import('@/server/services/agent-finds');
    // On Pretoria's centre: one the map lookup finds nearby, one it can't find, one it puts in Cape Town.
    await db.query(db.sql`insert into places (source, name, category_slug, lat, lng, address, city, status, review_note) values
      ('community', 'Found agent place', 'coffee', -25.7479, 28.2293, '5 Test Rd, Hatfield', 'Pretoria', 'pending', 'Found by agent. Source: https://example.com/a'),
      ('community', 'Lost agent place', 'coffee', -25.7479, 28.2293, 'nowhere', 'Pretoria', 'pending', 'Found by agent. Source: https://example.com/b'),
      ('community', 'Far agent place', 'coffee', -25.7479, 28.2293, 'far away', 'Pretoria', 'pending', 'Found by agent. Source: https://example.com/c')`);
    const fakeMap = async (text: string) =>
      text.includes('Hatfield') ? { lat: -25.75, lng: 28.24 } : text.includes('far away') ? { lat: -33.92, lng: 18.42 } : null;
    const r = await publishAgentFinds(fakeMap);
    expect(r.events).toBeGreaterThan(0); // the event filed in the earlier test
    const rows = await db.query<{ name: string; status: string; lat: number }>(db.sql`select name, status, lat from places where name like '% agent place' order by name`);
    expect(rows).toEqual([
      { name: 'Far agent place', status: 'pending', lat: -25.7479 },
      { name: 'Found agent place', status: 'published', lat: -25.75 },
      { name: 'Lost agent place', status: 'pending', lat: -25.7479 },
    ]);
  });

  it('accepts a festival that already opened but is still running, refuses one that ended', async () => {
    const { body: meta } = await call('GET');
    const base = { kind: 'event', venue_name: 'Kinderhuis', city_slug: 'pretoria', category_slug: meta.eventCategories[0].slug, source_url: 'https://example.com/lights' };
    const ago = new Date(Date.now() - 5 * 86_400_000).toISOString();
    expect((await call('POST', { ...base, title: 'Running lights fest', starts_at: ago, ends_at: future(10).toISOString() })).status).toBe(201);
    expect((await call('POST', { ...base, title: 'Ended lights fest', starts_at: ago })).status).toBe(400);
  });

  it('stores event photos, and fills photos into a known event that has none', async () => {
    const { body: meta } = await call('GET');
    const base = { kind: 'event', venue_name: 'Irene Farm', city_slug: 'pretoria', category_slug: meta.eventCategories[0].slug, source_url: 'https://example.com/m' };
    const withPhotos = { ...base, title: 'Photo test market', starts_at: future(12).toISOString(), images: ['https://example.com/1.jpg', 'https://example.com/2.jpg'] };
    expect((await call('POST', withPhotos)).status).toBe(201);
    const a = await db.one<{ image_url: string; gallery: string[] }>(db.sql`select image_url, gallery from events where title = 'Photo test market'`);
    expect(a).toEqual({ image_url: 'https://example.com/1.jpg', gallery: ['https://example.com/2.jpg'] });

    const bare = { ...base, title: 'Bare test market', starts_at: future(13).toISOString() };
    expect((await call('POST', bare)).status).toBe(201);
    expect((await call('POST', { ...bare, images: ['https://example.com/3.jpg'] })).body.status).toBe('duplicate');
    const b = await db.one<{ image_url: string | null }>(db.sql`select image_url from events where title = 'Bare test market'`);
    expect(b.image_url).toBe('https://example.com/3.jpg');
    expect((await call('POST', { ...bare, title: 'Http photo', images: ['http://example.com/x.jpg'] })).status).toBe(400);
  });

  it('files feeds as disabled import sources and lists what is live', async () => {
    const feed = { kind: 'source', feed: 'ical', name: 'Test venue calendar', url: 'https://example.com/venue.ics', city_slug: 'paarl' };
    expect((await call('POST', feed)).status).toBe(201);
    expect((await call('POST', feed)).body.status).toBe('duplicate');
    const s = await db.one<{ enabled: boolean; kind: string }>(db.sql`select enabled, kind from event_sources where url = 'https://example.com/venue.ics'`);
    expect(s).toEqual({ enabled: false, kind: 'ical' });
    expect((await call('POST', { ...feed, url: 'https://example.com/x', feed: 'rss' })).status).toBe(400);
    const { body } = await call('GET', undefined);
    expect(body.cities.some((c: { slug: string }) => c.slug === 'paarl')).toBe(true);
    const route = await import('@/app/api/agent/route');
    const res = await route.GET(new Request('http://test/api/agent?list=events', { headers: { authorization: 'Bearer test-agent-secret' } }));
    expect(Array.isArray((await res.json()).events)).toBe(true);
  });

  it('marks unknown times as TBC and auto-publishes only trusted finds', async () => {
    const { body: meta } = await call('GET');
    const base = { kind: 'event', venue_name: 'ICC', city_slug: 'durban', category_slug: meta.eventCategories[0].slug };
    expect((await call('POST', { ...base, title: 'TBC test gig', starts_at: future(20).toISOString(), source_url: 'https://example.com/a', time_tbc: true })).body.status).toBe('pending');
    const trusted = { ...base, title: 'Trusted test gig', starts_at: future(21).toISOString(), source_url: 'https://www.quicket.co.za/events/1-x/', images: ['https://example.com/p.jpg'] };
    expect((await call('POST', trusted)).body.status).toBe('published');
    const rows = await db.query<{ title: string; time_tbc: boolean; status: string }>(db.sql`select title, time_tbc, status from events where title in ('TBC test gig', 'Trusted test gig') order by title`);
    expect(rows).toEqual([{ title: 'TBC test gig', time_tbc: true, status: 'pending' }, { title: 'Trusted test gig', time_tbc: false, status: 'published' }]);
  });

  it('lists agent places with their source link', async () => {
    await db.query(db.sql`insert into places (source, name, category_slug, lat, lng, address, city, status, review_note)
      values ('community', 'Listed agent cafe', 'coffee', -25.75, 28.23, '1 Main', 'Pretoria', 'published', 'Found by agent. Source: https://example.com/cafe')`);
    const route = await import('@/app/api/agent/route');
    const res = await route.GET(new Request('http://test/api/agent?list=places', { headers: { authorization: 'Bearer test-agent-secret' } }));
    const { places } = await res.json();
    expect(places.find((p: { name: string }) => p.name === 'Listed agent cafe').source_url).toBe('https://example.com/cafe');
  });

  it('applies fix suggestions but never touches locked fields', async () => {
    const svc = await import('@/server/services/agent-finds');
    const ev = await db.one<{ id: string }>(db.sql`select id from events where title = 'Trusted test gig'`);
    await db.query(db.sql`update events set locked_fields = '{venue_name}' where id = ${ev.id}`);
    const fix = { kind: 'fix', target: 'event', id: ev.id, reason: 'Sold out on Quicket', source_url: 'https://example.com/s', changes: { sold_out: true, venue_name: 'Elsewhere' } };
    expect((await call('POST', fix)).status).toBe(201);
    expect((await call('POST', fix)).body.status).toBe('duplicate');
    expect((await call('POST', { ...fix, changes: { title: 'Hacked' } })).status).toBe(400);
    const f = await db.one<{ id: string }>(db.sql`select id from agent_fixes where target_id = ${ev.id}`);
    expect(await svc.applyFix(f.id)).toBe(true);
    const after = await db.one<{ sold_out: boolean; venue_name: string }>(db.sql`select sold_out, venue_name from events where id = ${ev.id}`);
    expect(after).toEqual({ sold_out: true, venue_name: 'ICC' });
    expect(await svc.applyFix(f.id)).toBe(false); // already applied
  });

  it('keeps rejection reasons for the agents to read', async () => {
    const svc = await import('@/server/services/agent-finds');
    const ev = await db.one<{ id: string }>(db.sql`select id from events where title = 'TBC test gig'`);
    await svc.rejectWithReason('event', ev.id, 'Too far out of town');
    const route = await import('@/app/api/agent/route');
    const res = await route.GET(new Request('http://test/api/agent?list=rejected', { headers: { authorization: 'Bearer test-agent-secret' } }));
    const { rejected } = await res.json();
    expect(rejected.find((r: { name: string }) => r.name === 'TBC test gig')).toMatchObject({ reason: 'Too far out of town', source_url: 'https://example.com/a' });
  });

  it('merges duplicate listings into the best one', async () => {
    const svc = await import('@/server/services/agent-finds');
    const when = future(30);
    const a = await db.one<{ id: string }>(db.sql`insert into events (source, title, category_slug, starts_at, city_slug, status)
      values ('admin', 'Carols & Kilts at Shongweni', ${(await db.one<{ slug: string }>(db.sql`select slug from categories where kind = 'event' limit 1`)).slug}, ${when}, 'durban', 'published') returning id`);
    const b = await db.one<{ id: string }>(db.sql`insert into events (source, title, category_slug, starts_at, city_slug, status, image_url, ticket_url)
      select 'admin', 'Carols and Kilts Shongweni 2026', category_slug, starts_at, city_slug, 'published', 'https://example.com/c.jpg', 'https://www.howler.co.za/e/1'
      from events where id = ${a.id} returning id`);
    await db.query(db.sql`insert into saved_events (user_id, event_id) values (${userId}, ${a.id})`);
    const group = (await svc.findDuplicateGroups()).find((g) => g.some((e) => e.id === a.id))!;
    expect(group.map((e) => e.id)).toEqual([b.id, a.id]); // the one with photos and a ticket link is kept
    await svc.mergeDuplicates(group[0].id, [a.id]);
    const rows = await db.query<{ id: string; status: string }>(db.sql`select id, status from events where id in (${a.id}, ${b.id})`);
    expect(rows.find((r) => r.id === a.id)!.status).toBe('rejected');
    expect(await db.maybeOne(db.sql`select 1 from saved_events where user_id = ${userId} and event_id = ${b.id}`)).toBeTruthy();
  });

  it('files places as pending and refuses bad input', async () => {
    const place = {
      kind: 'place', name: 'Hidden test coffee', category_slug: 'coffee', address: '1 Church St, Hatfield',
      city_slug: 'pretoria', lat: -25.75, lng: 28.23, source_url: 'https://example.com/coffee',
    };
    expect((await call('POST', place)).status).toBe(201);
    expect((await call('POST', { ...place, name: 'Other', lat: 51.5 })).status).toBe(400);
    expect((await call('POST', { ...place, name: 'Other', category_slug: 'nope' })).status).toBe(400);
    expect((await call('POST', { ...place, name: 'Other', lat: undefined })).status).toBe(400);
  });

  it('gives a pending find on its town centre its real pin when re-filed', async () => {
    const { getCity } = await import('@/lib/cities');
    const pta = getCity('pretoria')!;
    await db.query(db.sql`insert into places (source, name, category_slug, lat, lng, address, city, status, review_note)
      values ('community', 'Parked trail', 'hiking', ${pta.lat}, ${pta.lng}, 'Somewhere', 'Pretoria', 'pending', 'Found by agent. Source: x')`);
    const refile = { kind: 'place', name: 'Parked trail', category_slug: 'hiking', address: 'Hennops, Pretoria', city_slug: 'pretoria', lat: -25.83, lng: 27.98, source_url: 'https://example.com/t' };
    expect((await call('POST', refile)).body.status).toBe('duplicate');
    const row = await db.one<{ lat: number; lng: number }>(db.sql`select lat, lng from places where name = 'Parked trail'`);
    expect(row).toEqual({ lat: -25.83, lng: 27.98 });
  });
});
