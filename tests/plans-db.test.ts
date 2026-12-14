/**
 * Day plans against a real (embedded) PostgreSQL. Places are synthetic test rows;
 * the OpenStreetMap sync is skipped by marking their map cell as freshly synced.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const dir = mkdtempSync(join(tmpdir(), 'sommr-plans-'));
process.env.PGLITE_DIR = dir;
delete process.env.DATABASE_URL;

type Db = typeof import('@/server/db');
let db: Db;
let plans: typeof import('@/server/services/plans');
let owner: string;
let friend: string;
const place: Record<string, string> = {};

beforeAll(async () => {
  db = await import('@/server/db');
  plans = await import('@/server/services/plans');
  const { cellKey } = await import('@/server/places/service');
  await db.getDb();
  const mk = async (email: string, name: string) =>
    (await db.one<{ id: string }>(db.sql`
      insert into users (email, password_hash, display_name, city_slug, onboarded_at)
      values (${email}, 'x', ${name}, 'cape-town', now()) returning id`)).id;
  owner = await mk('owner@example.com', 'Reins');
  friend = await mk('friend@example.com', 'Thandi');
  const rows: [string, string, number, number][] = [
    ['coffee', 'Test Café', -34.105, 18.47],
    ['braai', 'Test Picnic Site', -34.08, 18.41],
    ['bars', 'Test Pub', -34.128, 18.449],
    ['scenic', 'Test Lookout', -34.11, 18.455],
  ];
  for (const [cat, name, lat, lng] of rows) {
    const r = await db.one<{ id: string }>(db.sql`
      insert into places (source, name, category_slug, lat, lng, status) values ('admin', ${name}, ${cat}, ${lat}, ${lng}, 'published') returning id`);
    place[cat] = r.id;
  }
  // Mark the cells as synced so tests never reach OpenStreetMap.
  const cats = (await db.query<{ slug: string }>(db.sql`select slug from categories where kind = 'place'`)).map((c) => c.slug);
  for (const [, , lat, lng] of rows) {
    for (let dl = -0.1; dl <= 0.1; dl += 0.05) {
      for (let dg = -0.1; dg <= 0.1; dg += 0.05) {
        for (const c of cats) {
          await db.query(db.sql`
            insert into place_sync_cells (cell, category_slug, synced_at, status) values (${cellKey(lat + dl, lng + dg)}, ${c}, now(), 'ok')
            on conflict do nothing`);
        }
      }
    }
  }
});

const input = (s: Partial<import('@/server/services/plans').StopInput>) => ({
  id: crypto.randomUUID(),
  time: null,
  kind: null,
  title: 'Stop',
  placeId: null,
  eventId: null,
  lat: null,
  lng: null,
  locked: false,
  stay: null,
  note: null,
  ...s,
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('map colours migration', () => {
  it('adds Bars & beer and the summer colours', async () => {
    const bars = await db.maybeOne<{ label: string; color: string }>(db.sql`select label, color from categories where slug = 'bars'`);
    expect(bars).toEqual({ label: 'Bars & beer', color: '#7c5cff' });
    const coffee = await db.one<{ color: string }>(db.sql`select color from categories where slug = 'coffee'`);
    expect(coffee.color).toBe('#ffd23f');
  });
});

describe('day plans', () => {
  let planId: string;

  it('builds a plan with timed stops, in time order', async () => {
    planId = await plans.createPlan(owner, { title: 'Saturday in Muizenberg', planDate: '2026-12-12' });
    await plans.saveStops(planId, owner, [
      input({ time: '16:00', title: 'A cold one', placeId: place.bars }),
      input({ time: '08:30', title: 'Coffee', placeId: place.coffee, locked: true, stay: 45, note: 'Bring cash' }),
      input({ title: 'Braai at Thandi’s' }),
    ]);
    const p = (await plans.getPlan(planId))!;
    expect(p.stops.map((s) => s.title)).toEqual(['Coffee', 'A cold one', 'Braai at Thandi’s']);
    expect(p.stops[0].place_name).toBe('Test Café');
    expect(p.stops[0].kind).toBe('coffee');
  });

  it('only lets the owner change it', async () => {
    await expect(plans.saveStops(planId, friend, [])).rejects.toThrow(/Only the person/);
    await expect(plans.reshufflePlan(planId, friend, { lat: -34.1, lng: 18.4 })).rejects.toThrow(/Only the person/);
    await expect(plans.addToPlan(planId, friend, { placeId: place.scenic }, 0)).rejects.toThrow(/Only the person/);
    await expect(plans.saveStops(planId, owner, [input({ time: '25:00' })])).rejects.toThrow(/time/);
    expect((await plans.getPlan(planId))!.stops).toHaveLength(3);
  });

  it('can’t change a stop in someone else’s plan by using its id', async () => {
    const mine = await plans.createPlan(friend, { title: 'Mine', planDate: null });
    const stolen = (await plans.getPlan(planId))!.stops[0].id;
    await expect(plans.saveStops(mine, friend, [input({ id: stolen, title: 'Hacked' })])).rejects.toThrow(/didn’t save/);
    expect((await plans.getPlan(planId))!.stops[0].title).toBe('Coffee');
    await plans.deletePlan(mine, friend);
  });

  it('reads places from our own data and keeps dropped pins in South Africa', async () => {
    const id = await plans.createPlan(owner, { title: 'Pins', planDate: null });
    await plans.saveStops(id, owner, [input({ title: 'Our spot', lat: -34.1, lng: 18.45 }), input({ title: 'Café', placeId: place.coffee, lat: 0, lng: 0 })]);
    const [pin, cafe] = (await plans.getPlan(id))!.stops;
    expect([pin.lat, pin.lng, pin.place_name]).toEqual([-34.1, 18.45, null]);
    expect([cafe.lat, cafe.lng, cafe.kind]).toEqual([-34.105, 18.47, 'coffee']);
    await expect(plans.saveStops(id, owner, [input({ lat: 51.5, lng: -0.1 })])).rejects.toThrow(/South Africa/);
    await expect(plans.saveStops(id, owner, [input({ placeId: crypto.randomUUID() })])).rejects.toThrow(/isn’t available/);
    await plans.deletePlan(id, owner);
  });

  it('keeps a stop whose place was taken down since', async () => {
    const gone = await db.one<{ id: string }>(db.sql`
      insert into places (source, name, category_slug, lat, lng, status) values ('admin', 'Closing Soon', 'wine', -34.1, 18.46, 'published') returning id`);
    const id = await plans.createPlan(owner, { title: 'Old favourite', planDate: null });
    const s = input({ title: 'Wine', placeId: gone.id });
    await plans.saveStops(id, owner, [s]);
    await db.query(db.sql`update places set status = 'hidden' where id = ${gone.id}`);
    await plans.saveStops(id, owner, [{ ...s, time: '11:00' }]);
    expect((await plans.getPlan(id))!.stops[0]).toMatchObject({ place_name: 'Closing Soon', start_time: '11:00' });
    await plans.deletePlan(id, owner);
  });

  it('adds a place where it was asked for and an event at its own time', async () => {
    const id = await plans.createPlan(owner, { title: 'Add to me', planDate: '2099-12-12' });
    await plans.saveStops(id, owner, [input({ time: '08:30', title: 'Coffee', placeId: place.coffee }), input({ time: '17:00', title: 'Beer', placeId: place.bars })]);
    await plans.addToPlan(id, owner, { placeId: place.scenic }, 1);
    const e = await db.one<{ id: string }>(db.sql`
      insert into events (source, title, category_slug, starts_at, venue_name, city_slug, lat, lng, status)
      values ('admin', 'Test gig', 'music', '2099-12-12T14:00:00+02:00', 'Test Hall', 'cape-town', -34.1, 18.45, 'published') returning id`);
    await plans.addToPlan(id, owner, { eventId: e.id }, 0);
    const stops = (await plans.getPlan(id))!.stops;
    expect(stops.map((s) => s.title)).toEqual(['Coffee', 'Test Lookout', 'Test gig', 'Beer']);
    expect(stops[2]).toMatchObject({ start_time: '14:00', locked: true, place_name: 'Test Hall' });
    await expect(plans.addToPlan(id, owner, { placeId: place.scenic }, 0)).rejects.toThrow(/already/);
    await plans.deletePlan(id, owner);
  });

  it('lets friends say they’re in and copy it', async () => {
    await plans.joinPlan(planId, friend, true);
    expect((await plans.getPlan(planId))!.members.map((m) => m.name)).toEqual(['Thandi']);
    const listed = await plans.listPlans(friend);
    expect(listed.map((l) => [l.title, l.role])).toEqual([['Saturday in Muizenberg', 'member']]);
    const copy = await plans.copyPlan(planId, friend);
    const copied = (await plans.getPlan(copy))!.stops;
    expect(copied).toHaveLength(3);
    expect(copied[0]).toMatchObject({ locked: true, stay_minutes: 45, note: 'Bring cash' });
    await plans.joinPlan(planId, friend, false);
    expect((await plans.getPlan(planId))!.members).toHaveLength(0);
  });

  it('fills a mood template with real places near the person', async () => {
    const id = await plans.createPlanFromMood(owner, { mood: 'sundowners', planDate: '2026-12-12', near: { lat: -34.105, lng: 18.47 } });
    const p = (await plans.getPlan(id))!;
    expect(p.title).toBe('Beach, braai, beer, sunset');
    expect(p.stops.map((s) => s.place_name)).toEqual(['Test Café', 'Test Picnic Site', 'Test Pub', 'Test Lookout']);
    expect(p.stops[3].start_time).toMatch(/^19:/);
  });

  it('reshuffles only the unlocked stops', async () => {
    await db.query(db.sql`
      insert into places (source, name, category_slug, lat, lng, status) values
        ('admin', 'Other Café', 'coffee', -34.106, 18.471, 'published'), ('admin', 'Other Pub', 'bars', -34.127, 18.448, 'published')`);
    const id = await plans.createPlan(owner, { title: 'Shuffle', planDate: null });
    await plans.saveStops(id, owner, [
      input({ time: '08:30', title: 'Test Café', placeId: place.coffee }),
      input({ time: '16:00', title: 'A cold one', placeId: place.bars, locked: true }),
      input({ time: '18:00', title: 'Our spot', lat: -34.12, lng: 18.45 }),
    ]);
    await plans.reshufflePlan(id, owner, { lat: -34.1, lng: 18.4 });
    const stops = (await plans.getPlan(id))!.stops;
    expect(stops.map((s) => s.place_name)).toEqual(['Other Café', 'Test Pub', null]);
    expect(stops.map((s) => s.title)).toEqual(['Other Café', 'A cold one', 'Our spot']);
  });

  it('starts when asked and shifts the rest to fit', async () => {
    const id = await plans.createPlanFromMood(owner, { mood: 'beach-day', planDate: '2026-12-12', near: { lat: -34.105, lng: 18.47 }, start: '11:30', maxLeg: 15 });
    const p = (await plans.getPlan(id))!;
    expect(p.max_leg_minutes).toBe(15);
    expect(p.stops[0].start_time).toBe('11:30');
    expect(p.stops[1].start_time! >= '12:15').toBe(true);
  });

  it('deletes with its stops', async () => {
    await plans.deletePlan(planId, owner);
    expect(await plans.getPlan(planId)).toBeNull();
  });
});
