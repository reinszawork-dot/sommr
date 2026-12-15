'use client';

import Link from 'next/link';
import { Reorder, useDragControls } from 'motion/react';
import { ArrowDown, ArrowUp, Car, ChevronDown, Footprints, GripVertical, Lock, LockOpen, Plus, ArrowLeftRight, Sunset, Trash2 } from 'lucide-react';
import type { CategoryLite } from '@/components/common/CategoryGlyph';
import { PAINTED } from '@/components/events/painted';
import { lateBy, stayOf } from '@/lib/planner';
import { stopName, type PlanStopView } from './types';
import { minutesLabel, type Leg } from './useLegs';

const STAYS = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360];

export interface RowActions {
  toggle: (id: string) => void;
  lock: (s: PlanStopView) => void;
  swap: (s: PlanStopView) => void;
  addAt: (index: number) => void;
  move: (from: number, to: number) => void;
  edit: (s: PlanStopView, change: { start_time: string; title: string; stay_minutes: number | null; note: string | null }) => void;
  remove: (s: PlanStopView) => void;
  dropped: (id: string) => void;
}

/** One stop and the trip to the next. Owners can drag it by the handle, or use Move up and Move down. */
export function StopRow({
  stop: s,
  index: i,
  count,
  next,
  leg,
  maxLeg,
  category,
  sun,
  open,
  current,
  full,
  act,
}: {
  stop: PlanStopView;
  index: number;
  count: number;
  next: PlanStopView | undefined;
  leg: Leg | null;
  maxLeg: number | null;
  category: CategoryLite | undefined;
  sun: { sunset: string; golden: string } | null;
  open: boolean;
  current: boolean;
  full: boolean;
  /** Null for people who can only look. */
  act: RowActions | null;
}) {
  const drag = useDragControls();
  const paint = Object.values(PAINTED)[i % Object.keys(PAINTED).length];
  // Bright pink never carries words, and the yellow body needs a cream stub to stand apart.
  const stub = paint.body === '#fbcd6b' ? 'var(--color-cream)' : 'var(--color-lemon)';
  const name = stopName(s);
  const href = s.place_id ? `/places/${s.place_id}` : s.event_id ? `/events/${s.event_id}` : null;
  // Stops are only out of time order while one is being dragged; new times come when it's dropped.
  const moving = !!(next?.start_time && s.start_time && next.start_time < s.start_time);
  const late = next && leg && !moving ? lateBy(s, next, leg.minutes) : 0;
  const showSun = sun && s.start_time && s.start_time >= sun.golden && s.start_time <= sun.sunset ? true : sun && s.kind === 'scenic' && i === count - 1;
  const sub = [s.title !== name ? s.title : category?.label, s.event_id ? s.place_name : null].filter(Boolean).join(' · ');

  const body = (
    <>
      {/* Each stop is a painted ticket: the time on the stub, the place on the painting, a new design every stop. */}
      <div className={`plan-ticket ${paint.ink === 'dark' ? 'plan-ticket-dark' : ''} ${current ? 'plan-ticket-on' : ''}`} style={{ ['--pt-body' as string]: paint.body, ['--pt-art' as string]: `url(${paint.art})`, ['--pt-stub' as string]: stub }}>
        <div className="plan-stub">
          <b>{s.start_time ?? 'Any'}</b>
          <small>{s.start_time ? `Stop ${i + 1}` : `time · ${i + 1}`}</small>
          <span className="sr-only">, stop {i + 1}</span>
        </div>
        <div className="plan-face">
          {act ? (
            <button type="button" onClick={() => act.toggle(s.id)} aria-expanded={open} className="plan-name flex max-w-full items-start gap-1 text-left">
              <span className="line-clamp-2">{name}</span>
              <ChevronDown size={18} className={`mt-1 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
              <span className="sr-only">, edit stop {i + 1}</span>
            </button>
          ) : href ? (
            <Link href={href} className="plan-name line-clamp-2 underline-offset-2 hover:underline">
              {name}
            </Link>
          ) : (
            <p className="plan-name line-clamp-2">{name}</p>
          )}
          {sub ? <p className="plan-sub script line-clamp-1">{sub}</p> : null}
          {s.note && !open ? <p className="mt-1 text-sm font-semibold">{s.note}</p> : null}
          {showSun && !open ? (
            <p className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold">
              <Sunset size={14} aria-hidden="true" /> Sunset at {sun!.sunset}
            </p>
          ) : null}
          {act ? (
            <div className="plan-tools">
              <button
                type="button"
                onClick={() => act.lock(s)}
                aria-pressed={s.locked}
                aria-label={`Lock ${name}`}
                title={s.locked ? 'Locked: keeps its time and place' : 'Lock its time and place'}
                className={s.locked ? 'is-on' : ''}
              >
                {s.locked ? <Lock size={17} aria-hidden="true" /> : <LockOpen size={17} aria-hidden="true" />}
              </button>
              <button type="button" onClick={() => act.swap(s)} aria-label={`Swap ${name} for somewhere else`} title="Swap">
                <ArrowLeftRight size={18} aria-hidden="true" />
              </button>
              <span
                onPointerDown={(e) => {
                  e.preventDefault();
                  drag.start(e);
                }}
                className="plan-grip"
                title="Drag to move"
                aria-hidden="true"
              >
                <GripVertical size={18} />
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {act && open ? (
        <form
          key={`${s.start_time}${s.locked}`}
          className="relative z-[1] mx-2 mt-0 space-y-3 rounded-b-2xl border-[3px] border-t-0 border-ink bg-cream p-3.5"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            act.edit(s, {
              start_time: String(f.get('time')),
              title: String(f.get('title')).trim() || name,
              stay_minutes: Number(f.get('stay')),
              note: String(f.get('note')).trim() || null,
            });
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-bold">
              Get there
              <input name="time" type="time" required step={300} defaultValue={s.start_time ?? '12:00'} className="input mt-1 !h-11 !px-3 font-bold" />
            </label>
            <label className="text-sm font-bold">
              Stay for
              <select name="stay" defaultValue={stayOf(s)} className="select mt-1 !h-11 !px-3">
                {[...new Set([...STAYS, stayOf(s)])].sort((a, b) => a - b).map((m) => (
                  <option key={m} value={m}>
                    {minutesLabel(m)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block text-sm font-bold">
            What’s the plan
            <input name="title" defaultValue={s.title} maxLength={80} className="input mt-1 !h-11 !px-3" />
          </label>
          <label className="block text-sm font-bold">
            Note for the group
            <input name="note" defaultValue={s.note ?? ''} maxLength={200} placeholder="Bring the cooler box" className="input mt-1 !h-11 !px-3" />
          </label>
          <div className="flex flex-wrap items-center gap-1">
            <button className="btn btn-primary btn-sm mr-1">Done</button>
            <button type="button" className="btn btn-icon btn-sm hover:bg-paper" disabled={i === 0} onClick={() => act.move(i, i - 1)} aria-label={`Move ${name} earlier`}>
              <ArrowUp size={17} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-icon btn-sm hover:bg-paper" disabled={i === count - 1} onClick={() => act.move(i, i + 1)} aria-label={`Move ${name} later`}>
              <ArrowDown size={17} aria-hidden="true" />
            </button>
            {href ? (
              <Link href={href} className="link px-2 text-sm font-semibold">
                More about it
              </Link>
            ) : null}
            <button type="button" className="btn btn-sm ml-auto text-danger hover:bg-danger-soft" onClick={() => act.remove(s)}>
              <Trash2 size={15} aria-hidden="true" /> Remove
            </button>
          </div>
        </form>
      ) : null}

      {next ? (
        <div className="plan-leg">
          {leg ? (
            <>
              {leg.mode === 'walk' ? <Footprints size={15} aria-hidden="true" /> : <Car size={15} aria-hidden="true" />}
              <span>
                {minutesLabel(leg.minutes)} {leg.mode} · {leg.km.toFixed(1)} km
                {late ? <span className="text-danger"> · {minutesLabel(late)} late</span> : maxLeg && leg.minutes > maxLeg ? <span className="text-ink-3"> · over your {maxLeg} min</span> : null}
              </span>
            </>
          ) : (
            // A stop typed in by hand has no spot on the map, so there is nothing to time.
            <span className="text-ink-3">No travel time: one of these stops isn&rsquo;t on the map</span>
          )}
          {act && !full ? (
            <button type="button" onClick={() => act.addAt(i + 1)} aria-label={`Add a stop between ${name} and ${stopName(next)}`} className="ml-auto inline-flex h-10 items-center gap-1 rounded-full px-3 text-pink-deep hover:bg-pink-soft">
              <Plus size={15} aria-hidden="true" /> Add here
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );

  if (!act) return <li data-row={s.id}>{body}</li>;
  return (
    <Reorder.Item value={s} as="li" data-row={s.id} dragListener={false} dragControls={drag} onDragEnd={() => act.dropped(s.id)} className="relative" whileDrag={{ scale: 1.02, zIndex: 5 }}>
      {body}
    </Reorder.Item>
  );
}
