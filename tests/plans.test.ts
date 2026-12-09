import { describe, expect, it } from 'vitest';
import { contrast, inkOn } from '@/lib/colors';
import { MOODS } from '@/lib/moods';
import { directionsUrl, nextSaturday, planSummary, sortStops, sundownerTime, travelEstimate, travelLabel } from '@/lib/plans';
import { CATEGORY_SEED } from '@/server/seed-data';

describe('day plan helpers', () => {
  it('estimates a short walk and a longer drive', () => {
    const walk = travelEstimate({ lat: -34.108, lng: 18.47 }, { lat: -34.11, lng: 18.472 });
    expect(walk?.mode).toBe('walk');
    const drive = travelEstimate({ lat: -34.108, lng: 18.47 }, { lat: -34.128, lng: 18.449 });
    expect(drive?.mode).toBe('drive');
    expect(travelLabel(drive!)).toMatch(/^About \d+ min drive$/);
    expect(travelEstimate({ lat: null, lng: null }, { lat: 1, lng: 1 })).toBeNull();
  });

  it('puts sundowners before a Cape Town summer sunset', () => {
    const t = sundownerTime('2026-12-13', -33.92, 18.42);
    expect(t).toMatch(/^19:[0-5][05]$/);
  });

  it('finds the coming Saturday in SA time', () => {
    expect(nextSaturday(new Date('2026-12-09T10:00:00+02:00'))).toBe('2026-12-12');
    expect(nextSaturday(new Date('2026-12-12T23:30:00+02:00'))).toBe('2026-12-12');
  });

  it('orders stops by time, untimed last', () => {
    const s = sortStops([
      { start_time: null, position: 0, title: 'c' },
      { start_time: '16:00', position: 1, title: 'b' },
      { start_time: '08:30', position: 2, title: 'a' },
    ]);
    expect(planSummary(s)).toBe('08:30 a → 16:00 b → c');
  });

  it('builds a directions link through each stop', () => {
    const url = directionsUrl([{ lat: -34.1, lng: 18.4 }, { lat: null, lng: null }, { lat: -34.2, lng: 18.5 }])!;
    expect(url).toContain('destination=-34.200000%2C18.500000');
    expect(url).toContain('waypoints=-34.100000%2C18.400000');
  });
});

describe('map colours', () => {
  it('gives every icon readable ink on its dot', () => {
    for (const c of CATEGORY_SEED) expect(contrast(c.color, inkOn(c.color)), c.slug).toBeGreaterThanOrEqual(4.5);
  });

  it('moods only use place kinds that exist', () => {
    const migrated = ['museums', 'animals', 'swimming', 'wine', 'fun', 'hiking', 'sights', 'activities'];
    const kinds = new Set([...CATEGORY_SEED.filter((c) => c.kind === 'place').map((c) => c.slug), ...migrated]);
    for (const m of MOODS) {
      for (const k of [...m.categories, ...m.plan.stops.map((s) => s.kind)]) expect(kinds.has(k), `${m.slug}: ${k}`).toBe(true);
    }
  });
});
