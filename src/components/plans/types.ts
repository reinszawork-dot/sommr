import type { DayStop } from '@/lib/planner';

export interface PlanStopView extends DayStop {
  id: string;
  title: string;
  place_id: string | null;
  event_id: string | null;
  place_name: string | null;
  lat: number | null;
  lng: number | null;
  note: string | null;
}

/** Something on the map (or in a list) that can become a stop. */
export type Candidate =
  | { type: 'place'; id: string; name: string; category: string; lat: number; lng: number; suburb: string | null }
  | { type: 'event'; id: string; name: string; category: string; lat: number; lng: number; time: string | null }
  | { type: 'pin'; name: string; lat: number; lng: number };

/** What people call a stop: the place if it has one, else the name they gave it. */
export const stopName = (s: Pick<PlanStopView, 'title' | 'place_name' | 'event_id'>) => (s.event_id ? s.title : s.place_name ?? s.title);

export function stopFrom(c: Candidate): PlanStopView {
  const time = c.type === 'event' ? c.time : null;
  return {
    id: crypto.randomUUID(),
    start_time: time,
    kind: c.type === 'pin' ? null : c.category,
    title: c.name.slice(0, 80),
    place_id: c.type === 'place' ? c.id : null,
    event_id: c.type === 'event' ? c.id : null,
    place_name: c.type === 'place' ? c.name : null,
    lat: c.lat,
    lng: c.lng,
    // An event starts when it starts.
    locked: time != null,
    stay_minutes: null,
    note: null,
  };
}
