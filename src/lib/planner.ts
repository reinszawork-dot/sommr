/** The day planner's rules: how times move when stops are added, moved or swapped. Shared by the page and the server. */
import { travelEstimate, type PlanPoint } from './plans';

export const MAX_STOPS = 12;

export interface DayStop extends PlanPoint {
  start_time: string | null;
  kind: string | null;
  locked: boolean;
  stay_minutes: number | null;
}

/** Minutes between two stops. The page passes real road times once it has them. */
export type TravelFn = (a: PlanPoint, b: PlanPoint) => number;
const estimate: TravelFn = (a, b) => travelEstimate(a, b)?.minutes ?? 0;

const STAY: Record<string, number> = { coffee: 45, beaches: 120, swimming: 90, braai: 120, restaurants: 90, bars: 90, markets: 90, scenic: 45, wine: 90, animals: 120 };
/** How long people usually stay, until they say otherwise. */
export const stayOf = (s: Pick<DayStop, 'kind' | 'stay_minutes'>) => s.stay_minutes ?? STAY[s.kind ?? ''] ?? 60;

const LATEST = 23 * 60 + 55;
export const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const toTime = (min: number) => {
  const m = Math.max(0, Math.min(LATEST, min));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const up5 = (min: number) => Math.ceil(min / 5) * 5;

/**
 * Make the times work in this order. Locked stops never change. An unlocked stop keeps its
 * time unless you couldn't get there by then; then it moves to the first time you could.
 */
export function retime<T extends DayStop>(stops: T[], travel: TravelFn = estimate): T[] {
  const out: T[] = [];
  stops.forEach((s, i) => {
    if (s.locked && s.start_time) return void out.push(s);
    const prev = out[i - 1];
    const ready = prev ? up5(toMin(prev.start_time!) + stayOf(prev) + travel(prev, s)) : null;
    const want = s.start_time ? toMin(s.start_time) : null;
    const nextLock = stops.slice(i + 1).find((n) => n.locked && n.start_time);
    const limit = nextLock ? toMin(nextLock.start_time!) : Infinity;
    let at = want ?? ready ?? 9 * 60;
    // First of the day, before a locked stop: leave in time for it.
    if (!prev && nextLock && at >= limit) at = Math.max(5 * 60, Math.floor((limit - stayOf(s) - travel(s, nextLock)) / 5) * 5);
    if (ready != null && (at < ready || at >= limit)) at = ready;
    // No room before a locked stop: keep the order anyway and let the page show it's tight.
    if (at > limit) at = prev ? Math.max(toMin(prev.start_time!), limit) : limit;
    out.push({ ...s, start_time: toTime(at) });
  });
  return out;
}

/** Earliest first. Equal times keep the order they're in. */
export const byTime = <T extends DayStop>(stops: T[]): T[] =>
  stops
    .map((s, i) => ({ s, i }))
    .sort((a, b) => (a.s.start_time && b.s.start_time ? toMin(a.s.start_time) - toMin(b.s.start_time) || a.i - b.i : a.s.start_time ? -1 : b.s.start_time ? 1 : a.i - b.i))
    .map(({ s }) => s);

/** After dragging: the day keeps its times, and the unlocked stops take them in their new order. */
export function reorder<T extends DayStop>(stops: T[], travel?: TravelFn): T[] {
  const times = stops.filter((s) => !s.locked && s.start_time).map((s) => s.start_time!).sort();
  let n = 0;
  return byTime(retime(stops.map((s) => (s.locked || !s.start_time ? s : { ...s, start_time: times[n++] })), travel));
}

/** Put a stop into the day at `index`. A stop that already has a fixed time goes where that time falls. */
export function insertStop<T extends DayStop>(stops: T[], stop: T, index: number, travel: TravelFn = estimate): T[] {
  if (stop.locked && stop.start_time) return retime(byTime([...stops, stop]), travel);
  const prev = stops[index - 1];
  const next = stops[index];
  let at: string | null = null;
  if (!prev && next?.start_time) at = toTime(Math.max(5 * 60, Math.floor((toMin(next.start_time) - stayOf(stop) - travel(stop, next)) / 5) * 5));
  else if (prev?.start_time) at = toTime(up5(toMin(prev.start_time) + stayOf(prev) + travel(prev, stop)));
  return byTime(retime([...stops.slice(0, index), { ...stop, start_time: at }, ...stops.slice(index)], travel));
}

/** Extra minutes of travel from going via `p` between two stops. */
export function addedMinutes(prev: PlanPoint | undefined, next: PlanPoint | undefined, p: PlanPoint, travel: TravelFn = estimate): number {
  if (!prev && !next) return 0;
  if (!prev) return travel(p, next!);
  if (!next) return travel(prev, p);
  return Math.max(0, travel(prev, p) + travel(p, next) - travel(prev, next));
}

/** Where a place fits with the least extra travel. Ties go later in the day. */
export function bestFit(stops: PlanPoint[], p: PlanPoint, travel: TravelFn = estimate): { index: number; minutes: number } {
  let best = { index: stops.length, minutes: Infinity };
  for (let i = stops.length; i >= 0; i--) {
    const minutes = addedMinutes(stops[i - 1], stops[i], p, travel);
    if (minutes < best.minutes) best = { index: i, minutes };
  }
  return best;
}

/** How many minutes late you'd be for the next stop (0 when there's time). */
export function lateBy(a: DayStop, b: DayStop, minutes: number): number {
  if (!a.start_time || !b.start_time) return 0;
  return Math.max(0, toMin(a.start_time) + stayOf(a) + minutes - toMin(b.start_time));
}
