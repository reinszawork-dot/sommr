import { describe, expect, it } from 'vitest';
import { eventWhen } from '@/components/events/EventCard';

const day = 86_400_000;
const ev = (startOffsetDays: number, endOffsetDays: number) => ({
  starts_at: new Date(Date.now() + startOffsetDays * day),
  ends_at: new Date(Date.now() + endOffsetDays * day),
  all_day: false,
  time_tbc: false,
});

describe('eventWhen for multi-day events', () => {
  it('says it is on now and when it ends', () => expect(eventWhen(ev(-3, 5))).toMatch(/^On now · until /));
  it('flags the last day', () => expect(eventWhen({ ...ev(-3, 0), ends_at: new Date(Date.now() + 60_000) })).toBe('On now · last day today'));
  it('shows a range before it starts', () => expect(eventWhen(ev(2, 9))).toMatch(/ – /));
});
