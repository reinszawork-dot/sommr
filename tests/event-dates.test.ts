import { describe, expect, it } from 'vitest';
import { dateBlock, dateRangeLabel, effectiveEnd, hasEnded, isMultiDay, lastDayKey } from '@/lib/event-dates';

const at = (iso: string) => new Date(iso);
const base = { starts_at: at('2026-12-18T17:00:00Z'), ends_at: null as Date | null, all_day: false, time_tbc: false };

describe('effectiveEnd and hasEnded', () => {
  it('uses the end time when there is one', () => expect(effectiveEnd({ ...base, ends_at: at('2026-12-18T21:00:00Z') })).toEqual(at('2026-12-18T21:00:00Z')));
  it('gives a timed event with no end six hours', () => expect(effectiveEnd(base)).toEqual(at('2026-12-18T23:00:00Z')));
  it('runs an all-day event with no end until midnight', () =>
    expect(effectiveEnd({ ...base, starts_at: at('2026-12-18T22:00:00Z'), all_day: true })).toEqual(at('2026-12-19T22:00:00Z')));
  it('runs a time-to-be-confirmed event until midnight', () => expect(effectiveEnd({ ...base, time_tbc: true })).toEqual(at('2026-12-18T22:00:00Z')));
  it('ignores an end before the start', () => expect(effectiveEnd({ ...base, ends_at: at('2026-12-17T10:00:00Z') })).toEqual(at('2026-12-18T23:00:00Z')));
  it('says a finished run has ended', () => {
    const run = { ...base, starts_at: at('2026-12-03T17:00:00Z'), ends_at: at('2026-12-13T20:00:00Z') };
    expect(hasEnded(run, at('2026-12-14T08:00:00Z'))).toBe(true);
    expect(hasEnded(run, at('2026-12-10T08:00:00Z'))).toBe(false);
  });
});

describe('multi-day dates', () => {
  const season = { ...base, starts_at: at('2026-12-03T17:00:00Z'), ends_at: at('2026-12-24T20:00:00Z') };
  it('spots a season of shows', () => expect(isMultiDay(season)).toBe(true));
  it('labels it with both days', () => expect(dateRangeLabel(season)).toBe('Thu 3 Dec – Thu 24 Dec'));
  it('gives the date block both days', () => expect(dateBlock(season)).toEqual({ multi: true, from: { day: '3', month: 'DEC' }, to: { day: '24', month: 'DEC' } }));
  it('handles runs across months', () =>
    expect(dateBlock({ ...season, starts_at: at('2026-11-28T08:00:00Z'), ends_at: at('2027-01-03T16:00:00Z') })).toEqual({
      multi: true,
      from: { day: '28', month: 'NOV' },
      to: { day: '3', month: 'JAN' },
    }));
  it('counts an end at midnight as the day before', () =>
    expect(lastDayKey({ ...base, all_day: true, starts_at: at('2026-12-18T22:00:00Z'), ends_at: at('2026-12-20T22:00:00Z') })).toBe('2026-12-20'));
  it('keeps a one-day event to one day', () => expect(isMultiDay({ ...base, ends_at: at('2026-12-18T21:00:00Z') })).toBe(false));
  it('keeps a night out past midnight to one day', () => expect(isMultiDay({ ...base, ends_at: at('2026-12-19T02:00:00Z') })).toBe(false));
  it('shows a single day for one-day events', () => expect(dateBlock(base)).toEqual({ multi: false, weekday: 'Fri', day: '18', month: 'DEC' }));
});
