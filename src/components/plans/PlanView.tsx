'use client';

import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { LazyMotion, Reorder, domMax } from 'motion/react';
import { ArrowLeft, Check, Copy, Link2, MessageCircle, Navigation, Pencil, Plus, Send, Shuffle, Trash2, Undo2, UserPlus } from 'lucide-react';
import { track } from '@/components/analytics/track';
import type { CategoryLite } from '@/components/common/CategoryGlyph';
import { useSignUpPrompt } from '@/components/shell/SignUpPrompt';
import { Avatar } from '@/components/ui/Avatar';
import { useConfirm } from '@/components/ui/Confirm';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { MAX_STOPS, bestFit, byTime, insertStop, reorder, retime } from '@/lib/planner';
import { directionsUrl, planSummary, whatsappUrl } from '@/lib/plans';
import { copyPlanAction, deletePlanAction, joinPlanAction, reshuffleAction, updatePlanAction } from '@/server/actions/plans';
import { PickedCard } from './PickedCard';
import { PlacePanel, type Choice } from './PlacePanel';
import { PlannerMap, type MapPin } from './PlannerMap';
import { StopRow, type RowActions } from './StopRow';
import { stopFrom, stopName, type Candidate, type PlanStopView } from './types';
import { isLocated, minutesLabel, useLegs } from './useLegs';
import { useSavedStops } from './useSavedStops';

export interface PlanViewData {
  id: string;
  title: string;
  date: string | null;
  /** "Sat 19 Dec", or null when no day is set. */
  dayLabel: string | null;
  ownerName: string;
  maxLeg: number | null;
  stops: PlanStopView[];
  members: { user_id: string; name: string }[];
}

type Point = { lat: number; lng: number };
/** index null: no gap chosen, so each place goes where it fits best. */
type Panel = { mode: 'add'; index: number | null; near: Point } | { mode: 'swap'; stop: PlanStopView };

const at = (p: Point): Point => ({ lat: p.lat, lng: p.lng });

export function PlanView({
  plan,
  viewer,
  categories,
  kinds,
  sun,
  shareUrl,
  anchor,
}: {
  plan: PlanViewData;
  viewer: { signedIn: boolean; isOwner: boolean; isMember: boolean };
  /** Every kind, places and events, for colours and icons. */
  categories: CategoryLite[];
  /** The kinds of place people can pick. */
  kinds: CategoryLite[];
  sun: { sunset: string; golden: string } | null;
  shareUrl: string;
  anchor: Point;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const askToJoin = useSignUpPrompt();
  const [pending, start] = useTransition();
  const [shuffling, setShuffling] = useState(false);
  const day = useSavedStops(plan.id, plan.stops);
  const { stops, commit } = day;
  const [open, setOpen] = useState<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [picked, setPicked] = useState<Candidate | null>(null);
  const [renaming, setRenaming] = useState(false);
  const scroller = useRef<HTMLElement>(null);
  const { legOf, travel } = useLegs(stops);

  const cat = (slug: string | null) => categories.find((c) => c.slug === slug);
  const full = stops.length >= MAX_STOPS;
  const located = stops.filter(isLocated);
  const legs = located.slice(1).map((s, i) => legOf(located[i], s)!);
  const around = legs.reduce((n, l) => n + l.minutes, 0);

  const pins: MapPin[] = stops.flatMap((s, i) =>
    isLocated(s) ? [{ id: s.id, label: String(i + 1), title: stopName(s), time: s.start_time, lat: s.lat, lng: s.lng, color: cat(s.kind)?.color ?? '#9a9a94' }] : [],
  );
  const options: MapPin[] = panel ? choices.map((c, i) => ({ id: c.id, label: String.fromCharCode(65 + i), title: c.name, time: null, lat: c.lat, lng: c.lng, color: '#fffbf6' })) : [];

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done?: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast(r.error ?? 'Something went wrong.', { tone: 'error' });
      else if (done) toast(done);
    });

  const closePanel = () => {
    setPanel(null);
    setChoices([]);
  };
  const openPanel = (p: Panel) => {
    setPicked(null);
    setChoices([]);
    setPanel(p);
    // On phones the list scrolls over the map; bring the map back so the choices show on it.
    scroller.current?.scrollTo({ top: 0 });
  };

  // ── Changes ──
  /** True (and says so) when this place or event is already another stop. */
  const alreadyIn = (c: Candidate, except?: string) => {
    const i = stops.findIndex((s) => s.id !== except && ((c.type === 'place' && s.place_id === c.id) || (c.type === 'event' && s.event_id === c.id)));
    if (i >= 0) toast(`${c.name} is already stop ${i + 1}`, { tone: 'info' });
    return i >= 0;
  };
  const insert = (stop: PlanStopView, index: number) => {
    const next = insertStop(day.latest.current, stop, index, travel);
    commit(next);
    setPicked(null);
    closePanel();
    setCurrent(stop.id);
    const i = next.findIndex((s) => s.id === stop.id);
    toast(`Added as stop ${i + 1}`, { detail: `${stopName(stop)}, ${next[i].start_time}` });
  };
  const swap = (old: PlanStopView, c: Candidate) => {
    if (alreadyIn(c, old.id)) return;
    const fresh = stopFrom(c);
    // "Lunch with sandy feet" still fits another restaurant, but not a museum.
    const title = c.type === 'place' && old.title !== old.place_name && old.kind === fresh.kind ? old.title : fresh.title;
    const swapped: PlanStopView = {
      ...fresh,
      id: old.id,
      title,
      note: old.note,
      stay_minutes: old.stay_minutes,
      start_time: fresh.start_time ?? old.start_time,
      locked: old.locked || fresh.locked,
    };
    commit(byTime(retime(byTime(day.latest.current.map((s) => (s.id === old.id ? swapped : s))), travel)));
    setPicked(null);
    closePanel();
    setCurrent(old.id);
    toast(`Swapped for ${c.name}`);
  };
  const rearrange = (next: PlanStopView[], moved: PlanStopView | undefined) => {
    if (!moved?.locked) return commit(reorder(next, travel));
    toast(`${stopName(moved)} is locked to ${moved.start_time}`, { tone: 'info', detail: 'Unlock it to move it.' });
    day.preview(day.latest.current);
  };
  const openGap = (index: number) => {
    const before = stops.slice(0, index).findLast(isLocated);
    openPanel({ mode: 'add', index, near: before && isLocated(before) ? at(before) : anchor });
  };

  const act: RowActions = {
    toggle: (id) => {
      setOpen((o) => (o === id ? null : id));
      setCurrent(id);
    },
    lock: (s) => commit(day.latest.current.map((x) => (x.id === s.id ? { ...x, locked: !x.locked } : x))),
    swap: (s) => openPanel({ mode: 'swap', stop: s }),
    addAt: openGap,
    move: (from, to) => {
      const next = [...day.latest.current];
      const [s] = next.splice(from, 1);
      next.splice(to, 0, s);
      rearrange(next, s);
    },
    edit: (s, change) => {
      // A time set by hand is a promise, so it stays put from then on.
      const locked = s.locked || change.start_time !== s.start_time;
      if (locked && !s.locked) toast(`Locked to ${change.start_time}`, { detail: 'The other stops move to fit.' });
      commit(byTime(retime(byTime(day.latest.current.map((x) => (x.id === s.id ? { ...x, ...change, locked } : x))), travel)));
      setOpen(null);
    },
    remove: (s) => {
      commit(day.latest.current.filter((x) => x.id !== s.id));
      setOpen(null);
      toast(`Removed ${stopName(s)}`);
    },
    dropped: (id) => {
      if (stops.every((s, i) => s.id === day.latest.current[i]?.id)) return;
      rearrange(stops, stops.find((s) => s.id === id));
    },
  };

  const reshuffle = async () => {
    setShuffling(true);
    await day.flush();
    const before = day.latest.current;
    const r = await reshuffleAction(plan.id).catch(() => ({ ok: false as const, error: 'That didn’t work. Check your connection and try again.' }));
    setShuffling(false);
    if (!r.ok) return toast(r.error, { tone: 'error' });
    const changed = r.stops.filter((s) => before.find((x) => x.id === s.id)?.place_id !== s.place_id).length;
    if (!changed) return toast('No other places close enough', { tone: 'info', detail: 'Try swapping one stop instead.' });
    day.adopt(r.stops);
    setOpen(null);
    toast(changed === 1 ? 'One new place' : `${changed} new places`);
  };

  const tapPin = (id: string) => {
    const c = choices.find((x) => x.id === id);
    if (c) return setPicked({ type: 'place', id: c.id, name: c.name, category: c.category, lat: c.lat, lng: c.lng, suburb: c.suburb });
    setPicked(null);
    setCurrent(id);
    document.querySelector(`[data-row="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  // ── Where the panel's choices would go ──
  const swapping = panel?.mode === 'swap' ? panel.stop : null;
  const gap = panel?.mode === 'add' ? panel.index : null;
  const swapAt = swapping ? stops.findIndex((s) => s.id === swapping.id) : -1;
  const prev = swapping ? stops.slice(0, swapAt).findLast(isLocated) : gap != null ? stops.slice(0, gap).findLast(isLocated) : undefined;
  const next = swapping ? stops.slice(swapAt + 1).find(isLocated) : gap != null ? stops.slice(gap).find(isLocated) : undefined;
  const between = prev && next ? `Between ${stopName(prev)} and ${stopName(next)}` : prev ? `After ${stopName(prev)}` : next ? `Before ${stopName(next)}` : null;
  const near = panel?.mode === 'add' ? panel.near : swapping && isLocated(swapping) ? at(swapping) : prev && isLocated(prev) ? at(prev) : anchor;
  const choose = (c: Candidate, index?: number) => {
    if (swapping) return swap(swapping, c);
    if (!alreadyIn(c)) insert(stopFrom(c), gap ?? index ?? bestFit(stops, c, travel).index);
  };

  // ── Sharing ──
  const people = [plan.ownerName, ...plan.members.map((p) => p.name)];
  const whoLine =
    people.length === 1 ? `${plan.ownerName}’s plan` : `${people.slice(0, -1).join(', ')} and ${people[people.length - 1]} ${people.length === 2 ? 'are' : 'are all'} in`;
  const shareText = `${plan.title}${plan.dayLabel ? ` · ${plan.dayLabel}` : ''}\n${planSummary(stops)}\n\nYou in?`;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast('Link copied', { detail: 'Paste it anywhere to share the plan.' });
      track('share');
    } catch {
      toast('Couldn’t copy the link.', { tone: 'error' });
    }
  };
  const send = async () => {
    if (!navigator.share) return copyLink();
    try {
      await navigator.share({ title: plan.title, text: shareText, url: shareUrl });
      track('share');
    } catch {
      /* they closed the share sheet */
    }
  };

  const rows = stops.map((s, i) => (
    <StopRow
      key={s.id}
      stop={s}
      index={i}
      count={stops.length}
      next={stops[i + 1]}
      leg={stops[i + 1] ? legOf(s, stops[i + 1]) : null}
      maxLeg={plan.maxLeg}
      category={cat(s.kind)}
      sun={sun}
      open={open === s.id}
      current={current === s.id}
      full={full}
      act={viewer.isOwner ? act : null}
    />
  ));

  return (
    <div className="fixed inset-x-0 bottom-[var(--bottom-nav-h)] top-14 overflow-hidden bg-paper lg:inset-y-0 lg:left-[var(--sidebar-w)] lg:right-0">
      <main id="main" ref={scroller} className="absolute inset-0 overflow-y-auto overscroll-contain lg:flex lg:overflow-hidden">
        <div className="sticky top-0 z-0 h-[46%] lg:relative lg:order-2 lg:h-full lg:min-w-0 lg:flex-1">
          <PlannerMap
            stops={pins}
            options={options}
            lines={legs.map((l) => l.line)}
            anchor={anchor}
            title={plan.title}
            current={current}
            onStop={tapPin}
            picking={viewer.isOwner ? { kinds, categories, day: plan.date } : null}
            picked={picked}
            onPick={setPicked}
            onFind={(center) => openPanel({ mode: 'add', index: null, near: center })}
          />
          {picked ? (
            <PickedCard
              key={`${picked.lat},${picked.lng}`}
              picked={picked}
              category={picked.type === 'pin' ? undefined : cat(picked.category)}
              stops={stops}
              fit={bestFit(stops, picked, travel)}
              action={swapping ? 'Swap in' : 'Add'}
              fixed={swapping ? `Instead of ${stopName(swapping)}` : between}
              full={full && !swapping}
              onAdd={choose}
              onClose={() => setPicked(null)}
            />
          ) : null}
        </div>

        <div className="relative z-10 -mt-5 min-h-[58%] rounded-t-[24px] bg-paper px-4 pb-8 pt-5 shadow-[0_-14px_36px_-18px_rgb(59_15_46/0.5)] sm:px-6 lg:order-1 lg:mt-0 lg:h-full lg:w-[440px] lg:shrink-0 lg:overflow-y-auto lg:rounded-none lg:border-r lg:border-line lg:pt-8 lg:shadow-none">
          {viewer.signedIn ? (
            <Link href="/plans" transitionTypes={['nav-back']} className="mb-3 hidden items-center gap-1.5 text-sm font-medium text-ink-3 hover:text-ink lg:inline-flex">
              <ArrowLeft size={16} aria-hidden="true" /> Day plans
            </Link>
          ) : null}

          {renaming ? (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                run(async () => {
                  const r = await updatePlanAction(plan.id, { title: String(f.get('title')), date: String(f.get('date') || '') || null });
                  if (r.ok) setRenaming(false);
                  return r;
                });
              }}
            >
              <input name="title" defaultValue={plan.title} maxLength={80} required autoFocus aria-label="Plan name" className="input !h-12 text-lg font-bold" />
              <div className="flex flex-wrap gap-2">
                <input name="date" type="date" defaultValue={plan.date ?? ''} aria-label="Day" className="input !h-11 !w-auto" />
                <button className="btn btn-primary btn-sm !h-11" disabled={pending}>
                  Save
                </button>
                <button type="button" className="btn btn-ghost btn-sm !h-11" onClick={() => setRenaming(false)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="display text-[1.75rem] leading-[1.05] lg:text-[2.1rem]">
                  {plan.title}
                  {viewer.isOwner ? (
                    <button
                      type="button"
                      onClick={() => setRenaming(true)}
                      className="ml-1 inline-grid h-9 w-9 place-items-center rounded-full align-middle text-ink-3 hover:bg-sand hover:text-ink"
                      aria-label="Rename or change the day"
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                  ) : null}
                </h1>
                <p className="mt-1 text-sm text-ink-3">
                  {[plan.dayLabel ?? 'No day picked yet', `${stops.length} ${stops.length === 1 ? 'stop' : 'stops'}`, around ? `${minutesLabel(around)} travel` : null].filter(Boolean).join(' · ')}
                </p>
              </div>
              <button type="button" onClick={send} className="btn btn-primary shrink-0">
                <Send size={16} aria-hidden="true" /> Send
              </button>
            </div>
          )}

          {!viewer.isOwner || people.length > 1 ? (
            <div className="mt-3 flex items-center gap-3">
              <span className="flex -space-x-2">
                {people.slice(0, 6).map((n, i) => (
                  <span key={i} className="rounded-full ring-2 ring-paper">
                    <Avatar name={n} size={28} />
                  </span>
                ))}
              </span>
              <span className="text-sm text-ink-3">{whoLine}</span>
            </div>
          ) : null}

          {!viewer.isOwner ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {viewer.isMember ? (
                <button type="button" disabled={pending} onClick={() => run(() => joinPlanAction(plan.id, false), 'You’re out of this one')} className="btn btn-ghost flex-1">
                  <Check size={17} aria-hidden="true" /> You’re in · Leave
                </button>
              ) : (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (askToJoin?.('Say you’re in')) return;
                    run(() => joinPlanAction(plan.id, true), `You’re in! ${plan.ownerName} will see it.`);
                  }}
                  className="btn btn-primary flex-1"
                >
                  <UserPlus size={17} aria-hidden="true" /> I’m in
                </button>
              )}
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  if (askToJoin?.('Make this plan your own')) return;
                  run(() => copyPlanAction(plan.id));
                }}
                className="btn btn-ghost flex-1"
              >
                <Copy size={16} aria-hidden="true" /> Copy to my plans
              </button>
            </div>
          ) : null}

          {stops.length ? (
            viewer.isOwner ? (
              // Reorder uses the full motion components, which the app-wide strict mode blocks.
              <LazyMotion features={domMax}>
                <Reorder.Group as="ol" axis="y" values={stops} onReorder={day.preview} className="mt-5" aria-label="Stops">
                  {rows}
                </Reorder.Group>
              </LazyMotion>
            ) : (
              <ol className="mt-5" aria-label="Stops">
                {rows}
              </ol>
            )
          ) : viewer.isOwner ? (
            <div className="mt-6">
              <p className="text-lg font-extrabold tracking-tight">Tap a pin on the map to start your day.</p>
              <p className="mt-1 text-ink-3">Tap an empty spot to drop your own pin, like a friend’s house. Each stop you add joins up with the last.</p>
            </div>
          ) : (
            <p className="mt-6 text-ink-3">No stops yet. {plan.ownerName} is still planning.</p>
          )}

          {viewer.isOwner ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {!full ? (
                <button type="button" onClick={() => openGap(stops.length)} className="btn btn-ghost flex-1 whitespace-nowrap">
                  <Plus size={17} aria-hidden="true" /> Add a stop
                </button>
              ) : null}
              {stops.some((s) => !s.locked && s.kind && !s.event_id) ? (
                <button type="button" onClick={reshuffle} disabled={shuffling} aria-label="Reshuffle the unlocked stops" title="Reshuffle the unlocked stops" className="btn btn-ghost flex-1 whitespace-nowrap">
                  {shuffling ? <Spinner /> : <Shuffle size={16} aria-hidden="true" />} Reshuffle
                </button>
              ) : null}
              {day.undo ? (
                <button type="button" onClick={day.undo} disabled={shuffling} className="btn btn-icon btn-ghost" aria-label="Undo the last change" title="Undo">
                  <Undo2 size={17} aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="mt-8 space-y-1 border-t border-line pt-4">
            <a href={whatsappUrl(`${shareText} ${shareUrl}`)} target="_blank" rel="noopener noreferrer" onClick={() => track('share')} className="plan-link">
              <MessageCircle size={18} aria-hidden="true" /> Send on WhatsApp
            </a>
            <button type="button" onClick={copyLink} className="plan-link">
              <Link2 size={18} aria-hidden="true" /> Copy the link
            </button>
            {located.length ? (
              <a href={directionsUrl(stops)!} target="_blank" rel="noopener noreferrer" onClick={() => track('directions_click')} className="plan-link">
                <Navigation size={18} aria-hidden="true" /> Directions for the whole day
              </a>
            ) : null}
            {viewer.isOwner ? (
              <button
                type="button"
                className="plan-link !text-danger"
                onClick={async () => {
                  if (await confirm({ title: 'Delete this plan?', body: 'Friends with the link won’t be able to open it any more.', confirmLabel: 'Delete', tone: 'danger' }))
                    run(() => deletePlanAction(plan.id));
                }}
              >
                <Trash2 size={18} aria-hidden="true" /> Delete plan
              </button>
            ) : null}
          </div>
          <p className="mt-4 text-xs text-ink-3">Travel times don’t include traffic. Places and roads © OpenStreetMap contributors.</p>
        </div>
      </main>

      {panel ? (
        <PlacePanel
          key={swapping ? swapping.id : `add-${gap}`}
          heading={swapping ? `Instead of ${stopName(swapping)}` : 'Find a place'}
          sub={between}
          action={swapping ? 'Swap in' : 'Add'}
          kinds={kinds}
          categories={categories}
          initialKind={swapping && kinds.some((k) => k.slug === swapping.kind) ? swapping.kind : null}
          prev={prev}
          next={next}
          anchor={near}
          exclude={stops.flatMap((s) => s.place_id ?? [])}
          travel={travel}
          onChoose={choose}
          onNote={swapping ? undefined : (title) => insert({ ...stopFrom({ type: 'pin', name: title, ...anchor }), lat: null, lng: null }, gap ?? stops.length)}
          onChoices={setChoices}
          onClose={closePanel}
        />
      ) : null}
    </div>
  );
}
