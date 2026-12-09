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
    await plans.addStop(planId, owner, { time: '16:00', kind: 'bars', title: 'A cold one', placeId: place.bars });
    await plans.addStop(planId, owner, { time: '08:30', kind: 'coffee', title: 'Coffee', placeId: place.coffee });
    await plans.addStop(planId, owner, { time: null, kind: null, title: 'Braai at Thandi’s', placeId: null });
    const p = (await plans.getPlan(planId))!;
    expect(p.stops.map((s) => s.title)).toEqual(['Coffee', 'A cold one', 'Braai at Thandi’s']);
    expect(p.stops[0].place_name).toBe('Test Café');
    expect(p.stops[0].kind).toBe('coffee');
  });

  it('only lets the owner change it', async () => {
    await expect(plans.addStop(planId, friend, { time: null, kind: null, title: 'x', placeId: null })).rejects.toThrow(/Only the person/);
    await expect(plans.addStop(planId, owner, { time: '25:00', kind: null, title: 'x', placeId: null })).rejects.toThrow(/time/);
  });

  it('lets friends say they’re in and copy it', async () => {
    await plans.joinPlan(planId, friend, true);
    expect((await plans.getPlan(planId))!.members.map((m) => m.name)).toEqual(['Thandi']);
    const listed = await plans.listPlans(friend);
    expect(listed.map((l) => [l.title, l.role])).toEqual([['Saturday in Muizenberg', 'member']]);
    const copy = await plans.copyPlan(planId, friend);
    expect((await plans.getPlan(copy))!.stops).toHaveLength(3);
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

  it('deletes with its stops', async () => {
    await plans.deletePlan(planId, owner);
    expect(await plans.getPlan(planId)).toBeNull();
  });
});
