import { describe, expect, it } from 'vitest';
import { addedMinutes, bestFit, insertStop, lateBy, reorder, retime, type DayStop } from '../src/lib/planner';

const stop = (name: string, start_time: string | null, extra: Partial<DayStop> = {}) => ({
  name,
  start_time,
  kind: null,
  locked: false,
  stay_minutes: 60,
  lat: null,
  lng: null,
  ...extra,
});
const ten = () => 10;
const day = (stops: { name: string; start_time: string | null }[]) => stops.map((s) => `${s.start_time} ${s.name}`);

describe('day planner times', () => {
  it('keeps times that work and moves only the ones you would miss', () => {
    const out = retime([stop('coffee', '08:30'), stop('beach', '09:00'), stop('lunch', '13:00')], ten);
    expect(day(out)).toEqual(['08:30 coffee', '09:40 beach', '13:00 lunch']);
  });

  it('never changes a locked stop, and says how late you would be', () => {
    const out = retime([stop('coffee', '08:30', { stay_minutes: 120 }), stop('show', '09:00', { locked: true })], ten);
    expect(day(out)).toEqual(['08:30 coffee', '09:00 show']);
    expect(lateBy(out[0], out[1], 10)).toBe(100);
  });

  it('gives the day’s times to the stops in their new order', () => {
    const out = reorder([stop('lunch', '13:00'), stop('coffee', '08:30'), stop('sunset', '19:00')], ten);
    expect(day(out)).toEqual(['08:30 lunch', '13:00 coffee', '19:00 sunset']);
  });

  it('moves a stop to either side of a locked one', () => {
    const lunch = stop('lunch', '12:30', { locked: true });
    expect(day(reorder([lunch, stop('coffee', '08:30')], ten))).toEqual(['12:30 lunch', '13:40 coffee']);
    expect(day(reorder([stop('walk', '15:00'), lunch], ten))).toEqual(['11:20 walk', '12:30 lunch']);
  });

  it('fits a new stop in after the one before it and shifts the rest', () => {
    const out = insertStop([stop('coffee', '08:30'), stop('beach', '10:00')], stop('market', null), 1, ten);
    expect(day(out)).toEqual(['08:30 coffee', '09:40 market', '10:50 beach']);
  });

  it('puts a new first stop before the day’s start, and starts an empty day at nine', () => {
    expect(day(insertStop([stop('beach', '10:00')], stop('coffee', null), 0, ten))).toEqual(['08:50 coffee', '10:00 beach']);
    expect(day(insertStop([], stop('coffee', null), 0, ten))).toEqual(['09:00 coffee']);
  });

  it('puts an event where its own time falls, whatever gap was asked for', () => {
    const out = insertStop([stop('coffee', '08:30'), stop('lunch', '13:00')], stop('market', '11:00', { locked: true }), 0, ten);
    expect(day(out)).toEqual(['08:30 coffee', '11:00 market', '13:00 lunch']);
  });

  it('never goes past midnight', () => {
    const out = retime([stop('dinner', '22:30', { stay_minutes: 120 }), stop('dancing', '23:00')], ten);
    expect(day(out)).toEqual(['22:30 dinner', '23:55 dancing']);
  });
});

describe('best fit', () => {
  const a = { lat: -34.1, lng: 18.4 };
  const b = { lat: -34.1, lng: 18.5 };
  const c = { lat: -34.1, lng: 18.6 };
  it('finds the gap that adds the least travel', () => {
    expect(bestFit([a, c], b).index).toBe(1);
    expect(bestFit([a, b], c).index).toBe(2);
    expect(bestFit([b, c], a).index).toBe(0);
    expect(bestFit([], a)).toEqual({ index: 0, minutes: 0 });
  });
  it('adds nothing for a place on the way', () => {
    expect(addedMinutes(a, c, b, (x, y) => Math.round(Math.abs(x.lng! - y.lng!) * 100))).toBe(0);
  });
});
