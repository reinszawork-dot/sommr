'use client';

import { useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { saveStopsAction } from '@/server/actions/plans';
import type { PlanStopView } from './types';

/** Shows each change at once and saves the whole day behind it, one save at a time, always with the latest version. */
export function useSavedStops(planId: string, initial: PlanStopView[]) {
  const toast = useToast();
  const [stops, setStops] = useState(initial);
  const [history, setHistory] = useState<PlanStopView[][]>([]);
  const latest = useRef(initial);
  const saved = useRef(initial);
  const running = useRef<Promise<void> | null>(null);

  const show = (next: PlanStopView[]) => {
    latest.current = next;
    setStops(next);
  };
  const remember = () => {
    const before = latest.current;
    setHistory((h) => [...h.slice(-19), before]);
  };
  const flush = (): Promise<void> => {
    running.current ??= (async () => {
      while (latest.current !== saved.current) {
        const sending = latest.current;
        const r = await saveStopsAction(
          planId,
          sending.map((s) => ({
            id: s.id,
            time: s.start_time,
            kind: s.kind,
            title: s.title,
            placeId: s.place_id,
            eventId: s.event_id,
            lat: s.lat,
            lng: s.lng,
            locked: s.locked,
            stay: s.stay_minutes,
            note: s.note,
          })),
        ).catch(() => ({ ok: false as const, error: 'That didn’t save. Check your connection and try again.' }));
        if (r.ok) saved.current = sending;
        else {
          toast(r.error, { tone: 'error' });
          show(saved.current);
        }
      }
    })().finally(() => {
      running.current = null;
    });
    return running.current;
  };

  return {
    stops,
    latest,
    flush,
    commit: (next: PlanStopView[]) => {
      remember();
      show(next);
      void flush();
    },
    /** While dragging: show the order; it's saved when the stop is dropped. */
    preview: setStops,
    /** Show a version the server has already saved. */
    adopt: (next: PlanStopView[]) => {
      remember();
      saved.current = next;
      show(next);
    },
    undo: history.length
      ? () => {
          setHistory((h) => h.slice(0, -1));
          show(history[history.length - 1]);
          void flush();
        }
      : null,
  };
}
