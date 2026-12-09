/**
 * The map's place sync: areas we already have are shown straight away and
 * refreshed in the background, and a failed download isn't retried by every
 * visitor. OpenStreetMap is mocked; the database is a temporary PGlite.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const dir = mkdtempSync(join(tmpdir(), 'sommr-places-'));
process.env.PGLITE_DIR = dir;
delete process.env.DATABASE_URL;

const fetchOsmPlaces = vi.fn();
vi.mock('@/server/places/osm', async (orig) => ({
  ...(await orig<typeof import('@/server/places/osm')>()),
  fetchOsmPlaces: (...args: unknown[]) => fetchOsmPlaces(...args),
}));

let db: typeof import('@/server/db');
let places: typeof import('@/server/places/service');
let beach: string;

const CELL = '-33.9:18.4';
const element = { sourceId: 'node/1', lat: -33.85, lng: 18.45, tags: { name: 'Test Beach', natural: 'beach' } };

beforeAll(async () => {
  db = await import('@/server/db');
  places = await import('@/server/places/service');
  await db.getDb();
  const [cat] = await db.query<{ slug: string }>(db.sql`select slug from categories where kind = 'place' and 'natural=beach' = any(osm_filters) limit 1`);
  beach = cat.slug;
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

beforeEach(async () => {
  fetchOsmPlaces.mockReset();
  await db.query(db.sql`delete from place_sync_cells`);
});

describe('ensureCells', () => {
  it('waits for an area it has never downloaded', async () => {
    fetchOsmPlaces.mockResolvedValue({ elements: [element], via: 'overpass' });
    const defer = vi.fn();
    const res = await places.ensureCells([CELL], [beach], { defer });
    expect(res.synced).toBe(1);
    expect(defer).not.toHaveBeenCalled();
    const [row] = await db.query<{ status: string }>(db.sql`select status from place_sync_cells where cell = ${CELL} and category_slug = ${beach}`);
    expect(row.status).toBe('ok');
  });

  it('answers at once for a stale area and refreshes it afterwards', async () => {
    await db.query(db.sql`insert into place_sync_cells (cell, category_slug, synced_at, status) values (${CELL}, ${beach}, now() - interval '30 days', 'ok')`);
    fetchOsmPlaces.mockResolvedValue({ elements: [element], via: 'overpass' });
    const tasks: (() => Promise<unknown>)[] = [];
    const res = await places.ensureCells([CELL], [beach], { defer: (t) => tasks.push(t) });
    expect(res).toEqual({ synced: 0, error: undefined });
    expect(fetchOsmPlaces).not.toHaveBeenCalled();
    expect(tasks).toHaveLength(1);
    await tasks[0]();
    expect(fetchOsmPlaces).toHaveBeenCalledTimes(1);
    const [row] = await db.query<{ fresh: boolean }>(db.sql`select synced_at > now() - interval '1 minute' as fresh from place_sync_cells where cell = ${CELL} and category_slug = ${beach}`);
    expect(row.fresh).toBe(true);
  });

  it('remembers a failed download so the next visitor does not wait on it', async () => {
    fetchOsmPlaces.mockRejectedValue(new Error('Overpass down'));
    const first = await places.ensureCells([CELL], [beach]);
    expect(first.error).toBeTruthy();
    expect(fetchOsmPlaces).toHaveBeenCalledTimes(1);

    const second = await places.ensureCells([CELL], [beach]);
    expect(second).toEqual({ synced: 0, error: undefined });
    expect(fetchOsmPlaces).toHaveBeenCalledTimes(1);
  });
});
