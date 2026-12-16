'use client';

import { wheelSideways } from '@/lib/wheel-sideways';
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, Heart, MapPin, PenLine, Search, Waypoints } from 'lucide-react';
import { CategoryDot, type CategoryLite } from '@/components/common/CategoryGlyph';
import { Spinner } from '@/components/ui/Spinner';
import { addedMinutes, type TravelFn } from '@/lib/planner';
import type { PlanPoint } from '@/lib/plans';
import type { PlaceDto } from '@/server/api';
import type { Candidate } from './types';
import { minutesLabel } from './useLegs';

export type Choice = PlaceDto & { minutes: number };
const LETTERS = 'ABCDEFGHIJKL';

/**
 * Find a place for the day: to fill a gap, or instead of a stop. The closest to the route
 * come first, lettered to match the pins on the map, each with the travel it adds.
 */
export function PlacePanel({
  heading,
  sub,
  action,
  kinds,
  categories,
  initialKind,
  prev,
  next,
  anchor,
  exclude,
  travel,
  onChoose,
  onNote,
  onChoices,
  onClose,
}: {
  heading: string;
  sub: string | null;
  action: string;
  kinds: CategoryLite[];
  categories: CategoryLite[];
  initialKind: string | null;
  prev?: PlanPoint;
  next?: PlanPoint;
  anchor: { lat: number; lng: number };
  exclude: string[];
  travel: TravelFn;
  onChoose: (c: Candidate) => void;
  /** Add a stop that is only a name, like "Braai at Thandi's". */
  onNote?: (title: string) => void;
  onChoices: (c: Choice[]) => void;
  onClose: () => void;
}) {
  const id = useId();
  const panel = useRef<HTMLElement>(null);
  const [kind, setKind] = useState<string | null>(initialKind);
  const [saved, setSaved] = useState(false);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<PlaceDto[] | null>(null);
  /** Map matches outside Somer's places (a Woolworths, a friend's street), added as pins. */
  const [spots, setSpots] = useState<{ label: string; lat: number; lng: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const text = q.trim();

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => {
      if (before?.isConnected) before.focus();
    };
  }, []);

  useEffect(() => {
    if (!kind && !text && !saved) {
      setFound(null);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(
      async () => {
        setLoading(true);
        setError(null);
        try {
          const params = new URLSearchParams(saved ? { saved: '1' } : { lat: String(anchor.lat), lng: String(anchor.lng) });
          if (!saved && kind) params.set('kind', kind);
          if (!saved && text) params.set('q', text);
          const r = await fetch(`/api/plans/suggest?${params}`, { signal: ctrl.signal });
          const d = await r.json();
          if (!r.ok) throw new Error(d.error ?? 'Couldn’t load places.');
          setFound(d.places);
          if (d.error) setError('Some places nearby couldn’t load just now.');
          setSpots([]);
          if (!saved && !kind && text && d.places.length < 3) {
            const g = await fetch(`/api/geocode?q=${encodeURIComponent(text)}&near=${anchor.lat.toFixed(3)},${anchor.lng.toFixed(3)}`, { signal: ctrl.signal });
            const gd = await g.json().catch(() => ({ results: [] }));
            if (g.ok) setSpots(gd.results);
          }
        } catch (err) {
          if (!ctrl.signal.aborted) setError((err as Error).message);
        } finally {
          if (!ctrl.signal.aborted) setLoading(false);
        }
      },
      text ? 350 : 0,
    );
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [kind, text, saved, anchor.lat, anchor.lng]);

  const hasRoute = !!(prev || next);
  const choices: Choice[] | null =
    found
      ?.filter((p) => !exclude.includes(p.id) && (!saved || !text || p.name.toLowerCase().includes(text.toLowerCase())))
      .map((p) => ({ ...p, minutes: hasRoute ? addedMinutes(prev, next, p, travel) : travel(anchor, p) }))
      // Places Somer people love most go first, then the least extra travel.
      .sort((a, b) => b.loved - a.loved || a.minutes - b.minutes)
      .slice(0, LETTERS.length) ?? null;

  const key = choices?.map((c) => c.id).join() ?? '';
  useEffect(() => {
    onChoices(choices ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const label = categories.find((c) => c.slug === kind)?.label;

  return (
    <section
      ref={panel}
      tabIndex={-1}
      aria-labelledby={`${id}-t`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      className="plan-panel fixed inset-x-0 bottom-[var(--bottom-nav-h)] z-40 flex h-[60dvh] flex-col rounded-t-[24px] border-t-[3px] border-ink bg-paper shadow-[0_-14px_36px_-18px_rgb(4_48_47/0.5)] outline-none lg:bottom-0 lg:right-auto lg:top-[var(--top-h)] lg:h-auto lg:w-[460px] lg:rounded-none lg:border-r-[3px] lg:border-t-0"
    >
      <div className="flex items-start gap-2 px-4 pt-4 lg:pt-8">
        <button type="button" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-sand" aria-label="Back to the day">
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <div className="min-w-0 pt-1">
          <h2 id={`${id}-t`} className="text-[1.4rem] font-extrabold leading-tight tracking-tight">
            {heading}
          </h2>
          {sub ? <p className="truncate text-sm text-ink-3">{sub}</p> : null}
        </div>
      </div>

      <div className="relative mx-4 mt-3">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a name, or a kind like bar or trail" aria-label="Search places by name or kind" maxLength={80} className="input !h-11 !rounded-full !pl-10" />
      </div>
      <div className="scroller mt-2.5 shrink-0 !gap-2 px-4 pb-2 lg:flex-wrap" role="group" aria-label="Kind of place" onWheel={wheelSideways}>
        <button type="button" className="chip" aria-pressed={saved} onClick={() => setSaved(!saved)}>
          <Heart size={14} aria-hidden="true" /> My saved
        </button>
        {kinds.map((c) => (
          <button
            key={c.slug}
            type="button"
            className="chip !pl-1.5"
            aria-pressed={!saved && kind === c.slug}
            onClick={() => {
              setKind(!saved && kind === c.slug ? null : c.slug);
              setSaved(false);
            }}
          >
            <CategoryDot category={c} size={22} />
            {c.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6">
        <p className="flex items-center gap-2 py-2 text-sm text-ink-3" role="status" aria-live="polite">
          {loading ? (
            <>
              <Spinner size={13} /> Finding places
            </>
          ) : error ? (
            <span className="text-danger">{error}</span>
          ) : !choices ? (
            'Pick a kind of place, search by name, or tap a pin on the map.'
          ) : choices.length ? (
            <>
              <Waypoints size={15} aria-hidden="true" /> {saved ? 'Your saved places' : text ? 'Matches' : label}, {hasRoute ? 'most loved first, then least extra travel' : 'most loved first, then closest'}
            </>
          ) : saved ? (
            'No saved places to add. Tap the heart on a place to save it.'
          ) : (
            'Nothing like that close by. Try another kind, or move the map and tap a pin.'
          )}
        </p>
        {choices?.length ? (
          <ul className="space-y-1">
            {choices.map((p, i) => {
              const cat = categories.find((c) => c.slug === p.category);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onChoose({ type: 'place', id: p.id, name: p.name, category: p.category, lat: p.lat, lng: p.lng, suburb: p.suburb })}
                    className="group flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-pink-soft"
                    aria-label={`${action} ${p.name}`}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 border-plum bg-paper text-sm font-extrabold text-plum" aria-hidden="true">
                      {LETTERS[i]}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold">{p.name}</span>
                      <span className="block truncate text-[13px] text-ink-3">{[cat?.label, p.suburb].filter(Boolean).join(' · ')}</span>
                    </span>
                    <span className="shrink-0 text-right text-[13px] font-semibold text-sea-deep">{hasRoute ? (p.minutes ? `adds ${minutesLabel(p.minutes)}` : 'on the way') : `${minutesLabel(p.minutes)} away`}</span>
                    <span className="shrink-0 rounded-full bg-pink-deep px-3 py-1.5 text-[13px] font-bold text-cream">{action}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
        {spots.length && text && !loading ? (
          <>
            <p className="pb-1 pt-3 text-sm text-ink-3">More on the map, added as a pin</p>
            <ul className="space-y-1">
              {spots.map((s) => {
                const [name, ...rest] = s.label.split(', ');
                return (
                  <li key={`${s.lat},${s.lng}`}>
                    <button
                      type="button"
                      onClick={() => onChoose({ type: 'pin', name, lat: s.lat, lng: s.lng })}
                      className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left transition-colors hover:bg-pink-soft"
                      aria-label={`${action} ${name}, ${rest.slice(0, 2).join(', ')}`}
                    >
                      <MapPin size={18} className="ml-2 shrink-0 text-sea-deep" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{name}</span>
                        <span className="block truncate text-[13px] text-ink-3">{rest.slice(0, 3).join(', ')}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-pink-deep px-3 py-1.5 text-[13px] font-bold text-cream">{action}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
        {onNote && text && !loading ? (
          <button type="button" onClick={() => onNote(text)} className="mt-3 flex min-h-12 w-full items-center gap-3 rounded-2xl px-2 py-2 text-left font-bold text-sea-deep hover:bg-sea-soft">
            <PenLine size={18} className="ml-2 shrink-0" aria-hidden="true" />
            <span className="min-w-0 truncate">Add “{text}” without a place</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
