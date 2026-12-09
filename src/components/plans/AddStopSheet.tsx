'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { m } from 'motion/react';
import { Check, PenLine, Plus, Search, X } from 'lucide-react';
import { CategoryDot, type CategoryLite } from '@/components/common/CategoryGlyph';
import { distanceLabel } from '@/components/places/PlaceCard';
import { SPRING } from '@/components/motion/MotionProvider';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { haversineKm } from '@/lib/cities';
import { travelEstimate, travelLabel } from '@/lib/plans';
import { addStopAction, setStopPlaceAction } from '@/server/actions/plans';
import type { PlaceDto } from '@/server/api';

type Mode = { kind: 'add'; n: number; defaultTime: string } | { kind: 'pick'; stopId: string; n: number; stopKind: string | null; title: string };

/**
 * "Add a stop": pick the vibe and a time, then a real place near the previous stop
 * (or search by name). A stop can also be just a note, like "Braai at Thandi's".
 * In pick mode it chooses the place for a stop that doesn't have one yet.
 */
export function AddStopSheet({
  planId,
  mode,
  categories,
  anchor,
  anchorLabel,
  onClose,
}: {
  planId: string;
  mode: Mode;
  categories: CategoryLite[];
  anchor: { lat: number; lng: number };
  anchorLabel: string;
  onClose: () => void;
}) {
  const id = useId();
  const toast = useToast();
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [kind, setKind] = useState<string | null>(mode.kind === 'pick' ? mode.stopKind : null);
  const [time, setTime] = useState(mode.kind === 'add' ? mode.defaultTime : '');
  const [title, setTitle] = useState('');
  const [q, setQ] = useState('');
  const [places, setPlaces] = useState<PlaceDto[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();
  const [savingId, setSavingId] = useState<string | null>(null);

  // Escape closes; focus stays inside the sheet and returns where it was.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>('button, input')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      if (e.key === 'Tab' && panel.current) {
        const items = [...panel.current.querySelectorAll<HTMLElement>('a, button:not(:disabled), input')];
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);

  useEffect(() => {
    if (!kind && !q.trim()) {
      setPlaces(null);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ lat: String(anchor.lat), lng: String(anchor.lng) });
        if (kind) params.set('kind', kind);
        if (q.trim()) params.set('q', q.trim());
        const r = await fetch(`/api/plans/suggest?${params}`, { signal: ctrl.signal });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? 'Couldn’t load places.');
        setPlaces(
          (d.places as PlaceDto[])
            .map((p) => ({ ...p, distanceKm: haversineKm(anchor.lat, anchor.lng, p.lat, p.lng) }))
            .sort((a, b) => a.distanceKm - b.distanceKm),
        );
        if (d.error) setError('Some places nearby couldn’t load just now.');
      } catch (err) {
        if (!ctrl.signal.aborted) setError((err as Error).message);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, q ? 350 : 0);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [kind, q, anchor.lat, anchor.lng]);

  const cat = categories.find((c) => c.slug === kind);

  const choose = (p: PlaceDto | null) => {
    setSavingId(p?.id ?? 'note');
    start(async () => {
      const r =
        mode.kind === 'pick'
          ? await setStopPlaceAction(planId, mode.stopId, p!.id)
          : await addStopAction(planId, { time: time || null, kind, title: title.trim() || p?.name || cat?.label || 'Stop', placeId: p?.id ?? null });
      setSavingId(null);
      if (!r.ok) return toast(r.error, { tone: 'error' });
      toast(mode.kind === 'pick' ? `Stop ${mode.n} is at ${p!.name}` : `Added stop ${mode.n}`);
      onClose();
    });
  };

  return (
    <m.div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <m.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        className="pb-safe relative flex max-h-[88dvh] w-full max-w-[520px] flex-col rounded-t-[24px] bg-paper shadow-[var(--shadow-float)] sm:rounded-[22px]"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1, transition: SPRING.snappy }}
        exit={{ y: 30, opacity: 0, transition: { duration: 0.15 } }}
      >
        <div className="flex items-center justify-between px-5 pb-2 pt-5">
          <h2 id={`${id}-t`} className="display text-[1.6rem]">
            {mode.kind === 'pick' ? `Pick a place for stop ${mode.n}` : `Add stop ${mode.n}`}
          </h2>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full hover:bg-sand" aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          {mode.kind === 'add' ? (
            <>
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-ink-3" id={`${id}-vibe`}>
                What’s the vibe?
              </p>
              <div className="scroller -mx-5 mt-2 !gap-2 px-5 pb-1" role="group" aria-labelledby={`${id}-vibe`}>
                {categories.map((c) => (
                  <button key={c.slug} type="button" className="chip !pl-1.5" aria-pressed={kind === c.slug} onClick={() => setKind(kind === c.slug ? null : c.slug)}>
                    <CategoryDot category={c} size={22} />
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-[auto_1fr] gap-3">
                <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wider text-ink-3">
                  When?
                  <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="input !h-11 !w-[8.5rem] text-base font-bold text-ink" step={300} />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold uppercase tracking-wider text-ink-3">
                  Call it (optional)
                  <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder={cat ? `e.g. ${cat.label}` : 'e.g. Coffee & a walk'} className="input !h-11 text-sm text-ink normal-case tracking-normal" />
                </label>
              </div>
            </>
          ) : (
            <p className="mt-1 text-sm text-ink-3">{mode.title}</p>
          )}

          <div className="relative mt-4">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search places by name"
              aria-label="Search places by name"
              className="input !h-11 !rounded-full !pl-10 text-sm"
            />
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-ink-3" role="status" aria-live="polite">
            {loading ? 'Finding places…' : places ? `${q.trim() ? 'Matches' : cat ? cat.label : 'Places'} near ${anchorLabel}` : 'Pick a vibe to see places nearby'}
          </p>
          {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
          {loading && !places ? (
            <div className="grid place-items-center py-8">
              <Spinner />
            </div>
          ) : places && places.length === 0 ? (
            <p className="py-5 text-sm text-ink-3">Nothing found nearby. Try another vibe, or search by name.</p>
          ) : places ? (
            <ul className="mt-1 divide-y divide-line">
              {places.slice(0, 15).map((p) => {
                const t = travelEstimate(anchor, p);
                return (
                  <li key={p.id} className="flex items-center gap-3 py-2.5">
                    <CategoryDot category={categories.find((c) => c.slug === p.category)} size={34} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{p.name}</span>
                      <span className="block truncate text-xs text-ink-3">
                        {[p.suburb, t && t.km > 0.05 ? travelLabel(t).replace('About ', '~') : distanceLabel(p.distanceKm ?? 0)].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => choose(p)}
                      className="btn btn-sm shrink-0 border-[1.5px] border-ink bg-paper font-bold hover:bg-ink hover:text-paper"
                      aria-label={`Add ${p.name}`}
                    >
                      {savingId === p.id ? <Spinner size={14} /> : mode.kind === 'pick' ? <Check size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
                      {mode.kind === 'pick' ? 'Pick' : 'Add'}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}

          {mode.kind === 'add' ? (
            <button
              type="button"
              disabled={saving || (!title.trim() && !kind)}
              onClick={() => choose(null)}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-ink text-sm font-bold disabled:opacity-40"
            >
              {savingId === 'note' ? <Spinner size={14} /> : <PenLine size={16} aria-hidden="true" />}
              Add it without a place
            </button>
          ) : null}
        </div>
      </m.div>
    </m.div>
  );
}
