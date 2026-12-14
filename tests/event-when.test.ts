import { describe, expect, it } from 'vitest';
import { eventWhen, rowWhen } from '@/components/events/EventCard';

const day = 86_400_000;
// Monday 14 Dec 2026, 13:00 in South Africa.
const now = new Date('2026-12-14T11:00:00Z');
const ev = (startOffsetDays: number, endOffsetDays: number) => ({
  starts_at: new Date(now.getTime() + startOffsetDays * day),
  ends_at: new Date(now.getTime() + endOffsetDays * day),
  all_day: false,
  time_tbc: false,
});

describe('eventWhen for multi-day events', () => {
  it('says it is on now, with the first and last day', () => expect(eventWhen(ev(-3, 5), now)).toBe('On now · Fri 11 Dec – Sat 19 Dec'));
  it('flags the last day', () => expect(eventWhen({ ...ev(-3, 0), ends_at: new Date(now.getTime() + 3_600_000) }, now)).toBe('Last day today · Fri 11 Dec – Mon 14 Dec'));
  it('shows the range before it starts', () => expect(eventWhen(ev(2, 9), now)).toBe('Wed 16 Dec – Wed 23 Dec'));
  it('treats a night out past midnight as one night', () =>
    expect(eventWhen({ ...ev(1, 1), ends_at: new Date(now.getTime() + day + 9 * 3_600_000) }, now)).toBe('Tomorrow · 13:00'));
});

describe('rowWhen', () => {
  it('shows start and end dates for long runs', () => expect(rowWhen(ev(-11, 10))).toBe('Thu 3 Dec – Thu 24 Dec · 13:00'));
  it('shows start and end times for one-day events', () =>
    expect(rowWhen({ ...ev(1, 1), ends_at: new Date(now.getTime() + day + 3 * 3_600_000) })).toBe('13:00 – 16:00'));
  it('shows only the start time when there is no end', () => expect(rowWhen({ ...ev(1, 1), ends_at: null })).toBe('13:00'));
});
