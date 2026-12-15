'use client';

import Link from 'next/link';
import { Reorder, useDragControls } from 'motion/react';
import { ArrowDown, ArrowUp, Car, ChevronDown, Footprints, GripVertical, Lock, LockOpen, Plus, ArrowLeftRight, Sunset, Trash2 } from 'lucide-react';
import type { CategoryLite } from '@/components/common/CategoryGlyph';
import { inkOn } from '@/lib/colors';
import { lateBy, stayOf } from '@/lib/planner';
import { stopName, type PlanStopView } from './types';
import { minutesLabel, type Leg } from './useLegs';

const STAYS = [15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 360];
const GREY = '#9a9a94';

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
  const color = category?.color ?? GREY;
  const name = stopName(s);
  const href = s.place_id ? `/places/${s.place_id}` : s.event_id ? `/events/${s.event_id}` : null;
  // Stops are only out of time order while one is being dragged; new times come when it's dropped.
  const moving = !!(next?.start_time && s.start_time && next.start_time < s.start_time);
  const late = next && leg && !moving ? lateBy(s, next, leg.minutes) : 0;
  const showSun = sun && s.start_time && s.start_time >= sun.golden && s.start_time <= sun.sunset ? true : sun && s.kind === 'scenic' && i === count - 1;
  const sub = [s.title !== name ? s.title : category?.label, s.event_id ? s.place_name : null].filter(Boolean).join(' · ');

  const body = (
    <>
      <div className={`relative flex items-center gap-3 rounded-2xl transition-colors ${current ? 'bg-pink-soft' : ''}`}>
        {next ? <span className="absolute -bottom-9 left-[19px] top-8 w-1 bg-sea" aria-hidden="true" /> : null}
        <span className="plan-badge relative z-[1]" style={{ background: color, color: inkOn(color) }} aria-hidden="true">
          {i + 1}
        </span>
        <div className="min-w-0 flex-1 py-1.5">
          {act ? (
            <button type="button" onClick={() => act.toggle(s.id)} aria-expanded={open} className="flex max-w-full items-center gap-1 text-left text-[1.06rem] font-extrabold leading-tight tracking-tight">
              <span className="line-clamp-2">{name}</span>
              <ChevronDown size={16} className={`shrink-0 text-ink-3 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
              <span className="sr-only">, edit stop {i + 1}</span>
            </button>
          ) : href ? (
            <Link href={href} className="line-clamp-2 text-[1.06rem] font-extrabold leading-tight tracking-tight underline-offset-2 hover:underline">
              {name}
            </Link>
          ) : (
            <p className="text-[1.06rem] font-extrabold leading-tight tracking-tight">{name}</p>
          )}
          <p className="mt-1 flex min-w-0 items-center gap-2 text-sm text-ink-3">
            {s.start_time ? <mark className="mark shrink-0">{s.start_time}</mark> : <span className="shrink-0 font-semibold">Any time</span>}
            <span className="truncate">{sub}</span>
          </p>
          {s.note && !open ? <p className="mt-1 text-sm font-medium text-ink-2">{s.note}</p> : null}
          {showSun && !open ? (
            <p className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
              <Sunset size={14} aria-hidden="true" /> Sunset at {sun!.sunset}
            </p>
          ) : null}
        </div>
        {act ? (
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => act.lock(s)}
              aria-pressed={s.locked}
              aria-label={`Lock ${name}`}
              title={s.locked ? 'Locked: keeps its time and place' : 'Lock its time and place'}
              className={`grid h-10 w-10 place-items-center rounded-full transition-colors ${s.locked ? 'bg-sea-deep text-cream' : 'text-plum hover:bg-sand'}`}
            >
              {s.locked ? <Lock size={17} aria-hidden="true" /> : <LockOpen size={17} aria-hidden="true" />}
            </button>
            <button type="button" onClick={() => act.swap(s)} aria-label={`Swap ${name} for somewhere else`} title="Swap" className="ml-1 grid h-10 w-10 place-items-center rounded-full bg-pink-soft text-pink-deep transition-colors hover:bg-pink-deep hover:text-cream">
              <ArrowLeftRight size={18} aria-hidden="true" />
            </button>
            <span
              onPointerDown={(e) => {
                e.preventDefault();
                drag.start(e);
              }}
              className="grid h-10 w-7 cursor-grab touch-none place-items-center text-ink-3 active:cursor-grabbing"
              title="Drag to move"
              aria-hidden="true"
            >
              <GripVertical size={18} />
            </span>
          </div>
        ) : null}
      </div>

      {act && open ? (
        <form
          key={`${s.start_time}${s.locked}`}
          className="relative z-[1] mb-1 ml-[52px] mt-1 space-y-3 rounded-2xl bg-sand p-3.5"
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
        <div className="relative flex min-h-9 items-center gap-1.5 pl-[52px] text-[13px] font-semibold text-sea-deep">
          {leg ? (
            <>
              {leg.mode === 'walk' ? <Footprints size={15} aria-hidden="true" /> : <Car size={15} aria-hidden="true" />}
              <span>
                {minutesLabel(leg.minutes)} {leg.mode} · {leg.km.toFixed(1)} km
                {late ? <span className="text-danger"> · {minutesLabel(late)} late</span> : maxLeg && leg.minutes > maxLeg ? <span className="text-ink-3"> · over your {maxLeg} min</span> : null}
              </span>
            </>
          ) : null}
          {act && !full ? (
            <button type="button" onClick={() => act.addAt(i + 1)} aria-label={`Add a stop between ${name} and ${stopName(next)}`} className="ml-auto inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-pink-deep hover:bg-pink-soft">
              <Plus size={15} aria-hidden="true" /> Add here
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );

  if (!act) return <li data-row={s.id}>{body}</li>;
  return (
    <Reorder.Item value={s} as="li" data-row={s.id} dragListener={false} dragControls={drag} onDragEnd={() => act.dropped(s.id)} className="relative bg-paper" whileDrag={{ scale: 1.02, zIndex: 5 }}>
      {body}
    </Reorder.Item>
  );
}
