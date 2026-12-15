'use client';

import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { LazyMotion, Reorder, domMax } from 'motion/react';
import { ArrowLeft, Check, Copy, Link2, MessageCircle, Navigation, Pencil, Plus, Send, Shuffle, Trash2, Undo2, UserPlus } from 'lucide-react';
import { track } from '@/components/analytics/track';
import type { CategoryLite } from '@/components/common/CategoryGlyph';
import { useSignUpPrompt } from '@/components/shell/SignUpPrompt';
import { Page } from '@/components/shell/AppShell';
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
  const mapBox = useRef<HTMLDivElement>(null);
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
    // Bring the map into view so the choices show on it.
    mapBox.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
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

  const owner = viewer.isOwner;
  const actions = (
    <div className="page-enter pbanner-acts" style={{ animationDelay: '340ms' }}>
      <a href={whatsappUrl(`${shareText} ${shareUrl}`)} target="_blank" rel="noopener noreferrer" onClick={() => track('share')} className="btn btn-primary">
        <MessageCircle size={17} aria-hidden="true" /> Send on WhatsApp
      </a>
      {owner ? (
        <>
          {stops.some((s) => !s.locked && s.kind && !s.event_id) ? (
            <button type="button" onClick={reshuffle} disabled={shuffling} title="Reshuffle the unlocked stops" className="btn btn-ghost plan-cream">
              {shuffling ? <Spinner /> : <Shuffle size={16} aria-hidden="true" />} Reshuffle
            </button>
          ) : null}
          {!full ? (
            <button type="button" onClick={() => openGap(stops.length)} className="btn btn-ghost plan-cream">
              <Plus size={17} aria-hidden="true" /> Add a stop
            </button>
          ) : null}
          {day.undo ? (
            <button type="button" onClick={day.undo} disabled={shuffling} className="btn btn-icon btn-ghost plan-cream" aria-label="Undo the last change" title="Undo">
              <Undo2 size={17} aria-hidden="true" />
            </button>
          ) : null}
        </>
      ) : viewer.isMember ? (
        <button type="button" disabled={pending} onClick={() => run(() => joinPlanAction(plan.id, false), 'You’re out of this one')} className="btn btn-ghost plan-cream">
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
          className="btn btn-ghost plan-cream"
        >
          <UserPlus size={17} aria-hidden="true" /> I’m in
        </button>
      )}
      {!owner ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (askToJoin?.('Make this plan your own')) return;
            run(() => copyPlanAction(plan.id));
          }}
          className="btn btn-ghost plan-cream"
        >
          <Copy size={16} aria-hidden="true" /> Copy to my plans
        </button>
      ) : null}
    </div>
  );

  return (
    <Page wide>
      {/* The banner: the plan's name on the painted picnic, the day in script, and what to do with it. */}
      <header className="pbanner pbanner-ink pbanner-plans -mt-6 lg:-mt-10" style={{ ['--pb-c' as string]: '#f16650', ['--pb-i' as string]: 'url(/art/painted/banner-plans.webp)' }}>
        <span className="pbanner-art" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-[1320px] px-4 sm:px-6 lg:px-10">
          {viewer.signedIn ? (
            <Link href="/plans" transitionTypes={['nav-back']} className="hand mb-4 inline-flex items-center gap-1.5 text-[1rem] uppercase tracking-[0.1em] hover:underline">
              <ArrowLeft size={16} aria-hidden="true" /> Day plans
            </Link>
          ) : null}
          <div className="pbanner-text">
            {renaming ? (
              <form
                className="max-w-md space-y-2"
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
                  <button type="button" className="btn btn-ghost btn-sm plan-cream !h-11" onClick={() => setRenaming(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <h1 className="pbanner-title">
                {plan.title}
                {owner ? (
                  <button
                    type="button"
                    onClick={() => setRenaming(true)}
                    className="ml-2 inline-grid h-11 w-11 place-items-center rounded-full border-2 border-ink bg-cream align-middle text-ink"
                    aria-label="Rename or change the day"
                  >
                    <Pencil size={18} aria-hidden="true" />
                  </button>
                ) : null}
                <span className="script pbanner-script">{plan.dayLabel ?? 'No day picked yet'}</span>
              </h1>
            )}
            <p className="page-enter pbanner-body font-medium" style={{ animationDelay: '260ms' }}>
              {[`${stops.length} ${stops.length === 1 ? 'stop' : 'stops'}`, around ? `${minutesLabel(around)} travel in all` : null].filter(Boolean).join(', ')}
            </p>
            {!owner || people.length > 1 ? (
              <div className="mt-3 flex items-center gap-3">
                <span className="flex -space-x-2">
                  {people.slice(0, 6).map((n, i) => (
                    <span key={i} className="rounded-full ring-2 ring-ink">
                      <Avatar name={n} size={28} />
                    </span>
                  ))}
                </span>
                <span className="text-sm font-semibold">{whoLine}</span>
              </div>
            ) : null}
            {actions}
          </div>
        </div>
      </header>

      <div className="plan-a">
        {/* On phones the map comes first, so a tapped pin and its stop are close. */}
        <div ref={mapBox} className="plan-map">
          <PlannerMap
            stops={pins}
            options={options}
            lines={legs.map((l) => l.line)}
            anchor={anchor}
            title={plan.title}
            current={current}
            onStop={tapPin}
            picking={owner ? { kinds, categories, day: plan.date } : null}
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

        <div className="min-w-0">
          {stops.length ? (
            owner ? (
              // Reorder uses the full motion components, which the app-wide strict mode blocks.
              <LazyMotion features={domMax}>
                <Reorder.Group as="ol" axis="y" values={stops} onReorder={day.preview} aria-label="Stops">
                  {rows}
                </Reorder.Group>
              </LazyMotion>
            ) : (
              <ol aria-label="Stops">{rows}</ol>
            )
          ) : owner ? (
            <div className="rounded-2xl border-[3px] border-ink bg-lemon p-5 shadow-[0_5px_0_var(--color-ink)]">
              <p className="hand text-[1.4rem] uppercase leading-tight">Tap a pin on the map to start your day.</p>
              <p className="mt-1 text-ink-2">Tap an empty spot to drop your own pin, like a friend’s house. Each stop you add joins up with the last.</p>
            </div>
          ) : (
            <p className="text-ink-3">No stops yet. {plan.ownerName} is still planning.</p>
          )}

          {owner && stops.length && !full ? (
            <button type="button" onClick={() => openGap(stops.length)} className="plan-add">
              <Plus size={18} aria-hidden="true" /> Add a stop at the end
            </button>
          ) : null}

          <div className="mt-8 space-y-1 border-t-2 border-dashed border-ink/40 pt-4">
            <button type="button" onClick={send} className="plan-link">
              <Send size={18} aria-hidden="true" /> Share another way
            </button>
            <button type="button" onClick={copyLink} className="plan-link">
              <Link2 size={18} aria-hidden="true" /> Copy the link
            </button>
            {located.length ? (
              <a href={directionsUrl(stops)!} target="_blank" rel="noopener noreferrer" onClick={() => track('directions_click')} className="plan-link">
                <Navigation size={18} aria-hidden="true" /> Directions for the whole day
              </a>
            ) : null}
            {owner ? (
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
      </div>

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
    </Page>
  );
}
