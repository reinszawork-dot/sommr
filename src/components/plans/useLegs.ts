'use client';

import { useCallback, useEffect, useState } from 'react';
import { travelEstimate, type PlanPoint } from '@/lib/plans';

export interface Leg {
  mode: 'walk' | 'drive';
  minutes: number;
  km: number;
  /** Along the road once it's known; until then a straight line. */
  line: [number, number][];
  road: boolean;
}

type Located = { lat: number; lng: number };
export const isLocated = <T extends PlanPoint>(s: T): s is T & Located => s.lat != null && s.lng != null;

const fmt = (p: Located) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`;
// Kept for the whole visit, so going back to an earlier order is instant. null: routing said no.
const roads = new Map<string, Omit<Leg, 'road'> | null>();

/** Travel between stops: an estimate at once, then the real road when it arrives. */
export function useLegs(stops: PlanPoint[]) {
  const [, redraw] = useState(0);
  const located = stops.filter(isLocated);
  const wanted = located
    .slice(1)
    .map((b, i) => `${fmt(located[i])}|${fmt(b)}`)
    .join(';');

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      for (const key of wanted.split(';')) {
        if (!key || roads.has(key)) continue;
        const [from, to] = key.split('|');
        fetch(`/api/route-leg?from=${from}&to=${to}`, { signal: ctrl.signal })
          .then(async (r) => {
            roads.set(key, r.ok ? await r.json() : null);
            redraw((n) => n + 1);
          })
          .catch(() => {
            /* offline or moved on: the estimate stays */
          });
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [wanted]);

  const legOf = useCallback((a: PlanPoint, b: PlanPoint): Leg | null => {
    if (!isLocated(a) || !isLocated(b)) return null;
    const road = roads.get(`${fmt(a)}|${fmt(b)}`);
    if (road) return { ...road, road: true };
    return { ...travelEstimate(a, b)!, line: [[a.lng, a.lat], [b.lng, b.lat]], road: false };
  }, []);
  const travel = useCallback((a: PlanPoint, b: PlanPoint) => legOf(a, b)?.minutes ?? 0, [legOf]);
  return { legOf, travel };
}

export const minutesLabel = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
