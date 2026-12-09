'use client';

import Link from 'next/link';
import { Fragment, useEffect, useState, useTransition } from 'react';
import { AnimatePresence } from 'motion/react';
import { Car, Check, Copy, Footprints, Link2, MapPin, MessageCircle, Navigation, Pencil, Plus, Sunset, Trash2, UserPlus, X } from 'lucide-react';
import type { CategoryLite } from '@/components/common/CategoryGlyph';
import { track } from '@/components/analytics/track';
import { useSignUpPrompt } from '@/components/shell/SignUpPrompt';
import { Avatar } from '@/components/ui/Avatar';
import { useConfirm } from '@/components/ui/Confirm';
import { CategoryIcon } from '@/components/ui/Icon';
import { useToast } from '@/components/ui/Toast';
import { inkOn } from '@/lib/colors';
import { directionsUrl, planSummary, travelEstimate, travelLabel, whatsappUrl } from '@/lib/plans';
import {
  copyPlanAction,
  deletePlanAction,
  joinPlanAction,
  removeStopAction,
  updatePlanAction,
  updateStopAction,
} from '@/server/actions/plans';
import { AddStopSheet } from './AddStopSheet';
import { PlanMap } from './PlanMap';

export interface PlanStopView {
  id: string;
  start_time: string | null;
  kind: string | null;
  title: string;
  place_id: string | null;
  place_name: string | null;
  lat: number | null;
  lng: number | null;
}

export interface PlanViewData {
  id: string;
  title: string;
  date: string | null;
  dateParts: { weekday: string; day: string; month: string } | null;
  ownerName: string;
  stops: PlanStopView[];
  members: { user_id: string; name: string }[];
}

const GREY = '#9a9a94';
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Only one map is made: beside the stops on wide screens, above them on phones. */
function useIsDesktop() {
  const [desktop, setDesktop] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return desktop;
}
const MAX_STOPS = 12;

function nextDefaultTime(stops: PlanStopView[]): string {
  const last = [...stops].reverse().find((s) => s.start_time)?.start_time;
  if (!last) return '10:00';
  const [h, m] = last.split(':').map(Number);
  return `${String(Math.min(h + 2, 22)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function PlanView({
  plan,
  viewer,
  categories,
  sun,
  shareUrl,
  anchor,
  anchorLabel,
}: {
  plan: PlanViewData;
  viewer: { signedIn: boolean; isOwner: boolean; isMember: boolean };
  categories: CategoryLite[];
  sun: { sunset: string; golden: string } | null;
  shareUrl: string;
  anchor: { lat: number; lng: number };
  anchorLabel: string;
}) {
  const toast = useToast();
  const confirm = useConfirm();
  const askToJoin = useSignUpPrompt();
  const [pending, start] = useTransition();
  const [sheet, setSheet] = useState<null | { kind: 'add' } | { kind: 'pick'; stop: PlanStopView; n: number }>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editingPlan, setEditingPlan] = useState(false);
  const desktop = useIsDesktop();
  const cat = (slug: string | null) => categories.find((c) => c.slug === slug);
  const colorOf = (s: PlanStopView) => cat(s.kind)?.color ?? GREY;

  const stops = plan.stops;
  const lastLocated = [...stops].reverse().find((s) => s.lat != null && s.lng != null);
  const sheetAnchor =
    sheet?.kind === 'pick'
      ? ([...stops.slice(0, sheet.n - 1)].reverse().find((s) => s.lat != null) as { lat: number; lng: number } | undefined) ?? anchor
      : lastLocated
        ? { lat: lastLocated.lat!, lng: lastLocated.lng! }
        : anchor;
  const sheetAnchorLabel =
    sheet?.kind === 'pick'
      ? (() => {
          const i = stops.slice(0, sheet.n - 1).map((s) => s.lat != null).lastIndexOf(true);
          return i >= 0 ? `stop ${i + 1}` : anchorLabel;
        })()
      : lastLocated
        ? `stop ${stops.indexOf(lastLocated) + 1}`
        : anchorLabel;

  const people = [plan.ownerName, ...plan.members.map((m) => m.name)];
  const whoLine =
    people.length === 1
      ? `${plan.ownerName}’s plan`
      : `${people.slice(0, -1).join(', ')} and ${people[people.length - 1]} ${people.length === 2 ? 'are' : 'are all'} in`;

  const shareText = `${plan.title}${plan.dateParts ? ` · ${plan.dateParts.weekday} ${plan.dateParts.day} ${plan.dateParts.month}` : ''}\n${planSummary(stops)}\n\nYou in? ${shareUrl}`;
  const route = directionsUrl(stops);

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, done?: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast(r.error ?? 'Something went wrong.', { tone: 'error' });
      else if (done) toast(done);
    });

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast('Link copied', { detail: 'Paste it anywhere to share the plan.' });
      track('share');
    } catch {
      toast('Couldn’t copy the link.', { tone: 'error' });
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
      <div className="min-w-0">
        {/* Header: the day as a tilted date block, and the plan's name. */}
        <div className="flex items-start gap-4">
          {plan.dateParts ? (
            <span className="mt-2 flex h-[86px] w-[72px] shrink-0 -rotate-[4deg] flex-col items-center justify-center rounded-2xl bg-mark leading-none shadow-[0_0_0_1.5px_#000]">
              <span className="text-[11px] font-bold uppercase tracking-wider">{plan.dateParts.weekday}</span>
              <span className="text-[2rem] font-extrabold">{plan.dateParts.day}</span>
              <span className="text-[11px] font-bold uppercase tracking-wider">{plan.dateParts.month}</span>
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="eyebrow">{viewer.isOwner ? 'Your day plan' : `${plan.ownerName} invited you`}</p>
            {editingPlan ? (
              <form
                className="mt-2 space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  run(async () => {
                    const r = await updatePlanAction(plan.id, { title: String(f.get('title')), date: String(f.get('date') || '') || null });
                    if (r.ok) setEditingPlan(false);
                    return r;
                  });
                }}
              >
                <input name="title" defaultValue={plan.title} maxLength={80} required aria-label="Plan name" className="input !h-12 text-lg font-bold" />
                <div className="flex flex-wrap gap-2">
                  <input name="date" type="date" defaultValue={plan.date ?? ''} aria-label="Day" className="input !h-11 !w-auto" />
                  <button className="btn btn-primary btn-sm" disabled={pending}>
                    Save
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditingPlan(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <h1 className="display wave-under mt-1 w-fit text-[2.15rem] leading-[1.03] sm:text-[2.6rem]">
                {plan.title}
                {viewer.isOwner ? (
                  <button type="button" onClick={() => setEditingPlan(true)} className="ml-2 inline-grid h-9 w-9 place-items-center rounded-full align-middle text-ink-3 hover:bg-sand hover:text-ink" aria-label="Rename or change the day">
                    <Pencil size={17} aria-hidden="true" />
                  </button>
                ) : null}
              </h1>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <span className="flex -space-x-2">
            {people.slice(0, 6).map((n, i) => (
              <span key={i} className="rounded-full ring-2 ring-paper">
                <Avatar name={n} size={30} />
              </span>
            ))}
          </span>
          <span className="text-sm text-ink-3">{whoLine}</span>
        </div>

        {/* On phones the map sits above the stops. */}
        {desktop === false ? (
          <div className="mt-5">
            <PlanMap stops={mapStops(stops, colorOf)} anchor={anchor} title={plan.title} />
          </div>
        ) : null}

        {/* The stops, in time order, with travel time between them. */}
        {stops.length ? (
          <ol className="relative mt-6">
            {stops.map((s, i) => {
              const c = cat(s.kind);
              const color = colorOf(s);
              const next = stops[i + 1];
              const leg = next ? travelEstimate(s, next) : null;
              const showSun = sun && s.start_time && (s.kind === 'scenic' || (toMin(s.start_time) >= toMin(sun.golden) - 60 && toMin(s.start_time) <= toMin(sun.sunset)));
              return (
                <Fragment key={s.id}>
                  <li className="relative flex gap-3">
                    {next ? <span className="absolute bottom-[-12px] left-[17px] top-9 border-l-[2.5px] border-dashed border-ink" aria-hidden="true" /> : null}
                    <span
                      className="relative z-[1] grid h-9 w-9 shrink-0 place-items-center rounded-full border-[2.5px] border-paper text-base font-extrabold shadow-[0_0_0_1.5px_#000]"
                      style={{ background: color, color: inkOn(color) }}
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1 rounded-2xl border-[1.5px] border-line bg-paper px-3.5 py-3">
                      {editing === s.id ? (
                        <form
                          className="space-y-2"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const f = new FormData(e.currentTarget);
                            run(async () => {
                              const r = await updateStopAction(plan.id, s.id, { time: String(f.get('time') || '') || null, title: String(f.get('title')) });
                              if (r.ok) setEditing(null);
                              return r;
                            });
                          }}
                        >
                          <div className="flex gap-2">
                            <input name="time" type="time" step={300} defaultValue={s.start_time ?? ''} aria-label="Time" className="input !h-10 !w-[7.5rem] font-bold" />
                            <input name="title" defaultValue={s.title} maxLength={80} required aria-label="What’s the plan" className="input !h-10 flex-1" />
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button className="btn btn-primary btn-sm" disabled={pending}>
                              Save
                            </button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm ml-auto text-danger hover:bg-danger-soft"
                              onClick={() => run(() => removeStopAction(plan.id, s.id), `Removed “${s.title}”`)}
                            >
                              <Trash2 size={15} aria-hidden="true" /> Remove
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            {s.start_time ? <mark className="mark text-[1.05rem]">{s.start_time}</mark> : <span className="text-xs font-semibold text-ink-3">Any time</span>}
                            {c ? (
                              <span className="tag text-ink" style={{ background: `color-mix(in srgb, ${c.color} 22%, white)`, boxShadow: `inset 0 0 0 1px ${c.color}`, border: 0 }}>
                                <CategoryIcon name={c.icon} size={12} strokeWidth={2.2} />
                                {c.label}
                              </span>
                            ) : null}
                            {viewer.isOwner ? (
                              <button type="button" onClick={() => setEditing(s.id)} className="ml-auto grid h-8 w-8 place-items-center rounded-full text-ink-3 hover:bg-sand hover:text-ink" aria-label={`Edit stop ${i + 1}`}>
                                <Pencil size={15} aria-hidden="true" />
                              </button>
                            ) : null}
                          </div>
                          <p className="mt-1 text-[1.02rem] font-extrabold leading-snug tracking-tight">{s.title}</p>
                          {s.place_name && s.place_name !== s.title ? (
                            <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-3">
                              <MapPin size={13} className="shrink-0" aria-hidden="true" />
                              {s.place_id ? (
                                <Link href={`/places/${s.place_id}`} className="truncate underline-offset-2 hover:underline">
                                  {s.place_name}
                                </Link>
                              ) : (
                                <span className="truncate">{s.place_name}</span>
                              )}
                            </p>
                          ) : viewer.isOwner && s.kind ? (
                            <button type="button" onClick={() => setSheet({ kind: 'pick', stop: s, n: i + 1 })} className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-bold underline underline-offset-2">
                              <MapPin size={13} aria-hidden="true" /> Pick a place
                            </button>
                          ) : null}
                          {showSun ? (
                            <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
                              <Sunset size={14} aria-hidden="true" /> Sunset <mark className="mark">{sun.sunset}</mark>
                              <span className="font-normal text-ink-3">· golden hour from {sun.golden}</span>
                            </p>
                          ) : null}
                        </>
                      )}
                    </div>
                  </li>
                  {next ? (
                    <li className="flex items-center gap-1.5 py-2.5 pl-[50px] text-xs font-semibold text-ink-3" aria-label={leg ? travelLabel(leg) : 'Then'}>
                      {leg ? (
                        <>
                          {leg.mode === 'walk' ? <Footprints size={13} aria-hidden="true" /> : <Car size={13} aria-hidden="true" />}
                          {travelLabel(leg)}
                        </>
                      ) : (
                        <span aria-hidden="true">&nbsp;</span>
                      )}
                    </li>
                  ) : null}
                </Fragment>
              );
            })}
          </ol>
        ) : (
          <div className="well mt-6 p-6 text-center">
            <p className="font-bold">No stops yet</p>
            <p className="mt-1 text-sm text-ink-3">Coffee in the morning, a braai at lunch, a cold one later? Add your first stop.</p>
          </div>
        )}

        {viewer.isOwner && stops.length < MAX_STOPS ? (
          <button
            type="button"
            onClick={() => setSheet({ kind: 'add' })}
            className={`mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-ink text-[0.95rem] font-bold transition-colors hover:bg-sand ${stops.length ? 'sm:ml-12 sm:w-[calc(100%-3rem)]' : ''}`}
          >
            <Plus size={18} aria-hidden="true" /> Add a stop
          </button>
        ) : null}

        {/* Sharing and joining. */}
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <a
            href={whatsappUrl(shareText)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('share')}
            className="btn border-[1.5px] border-ink bg-[#25d366] font-bold text-ink hover:bg-[#1fc15c]"
          >
            <MessageCircle size={17} aria-hidden="true" /> Send on WhatsApp
          </a>
          <button type="button" onClick={copyLink} className="btn btn-ghost border-[1.5px] border-ink font-bold">
            <Link2 size={17} aria-hidden="true" /> Copy link
          </button>
          {!viewer.isOwner ? (
            viewer.isMember ? (
              <button type="button" disabled={pending} onClick={() => run(() => joinPlanAction(plan.id, false), 'You’re out of this one')} className="btn btn-ghost border-[1.5px] border-ink font-bold">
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
                className="btn btn-primary font-bold"
              >
                <UserPlus size={17} aria-hidden="true" /> I’m in
              </button>
            )
          ) : null}
          {!viewer.isOwner ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                if (askToJoin?.('Make this plan your own')) return;
                run(() => copyPlanAction(plan.id));
              }}
              className="btn btn-ghost border-[1.5px] border-ink font-bold"
            >
              <Copy size={16} aria-hidden="true" /> Copy to my plans
            </button>
          ) : null}
          {route ? (
            <a href={route} target="_blank" rel="noopener noreferrer" onClick={() => track('directions_click')} className="btn btn-ghost border-[1.5px] border-line font-bold sm:col-span-2">
              <Navigation size={16} aria-hidden="true" /> Directions for the whole day
            </a>
          ) : null}
        </div>

        {viewer.isOwner ? (
          <button
            type="button"
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-ink-3 hover:text-danger"
            onClick={async () => {
              if (await confirm({ title: 'Delete this plan?', body: 'Friends with the link won’t be able to open it any more.', confirmLabel: 'Delete', tone: 'danger' })) {
                run(() => deletePlanAction(plan.id));
              }
            }}
          >
            <X size={15} aria-hidden="true" /> Delete plan
          </button>
        ) : null}
        <p className="mt-4 text-xs text-ink-3">Travel times are rough estimates. Places © OpenStreetMap contributors.</p>
      </div>

      {desktop ? (
        <div className="sticky top-8">
          <PlanMap stops={mapStops(stops, colorOf)} anchor={anchor} title={plan.title} />
        </div>
      ) : null}

      <AnimatePresence>
        {sheet ? (
          <AddStopSheet
            key="sheet"
            planId={plan.id}
            categories={categories}
            anchor={sheetAnchor}
            anchorLabel={sheetAnchorLabel}
            onClose={() => setSheet(null)}
            mode={
              sheet.kind === 'add'
                ? { kind: 'add', n: stops.length + 1, defaultTime: nextDefaultTime(stops) }
                : { kind: 'pick', stopId: sheet.stop.id, n: sheet.n, stopKind: sheet.stop.kind, title: sheet.stop.title }
            }
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function mapStops(stops: PlanStopView[], colorOf: (s: PlanStopView) => string) {
  return stops.map((s, i) => ({ id: s.id, n: i + 1, title: s.title, time: s.start_time, place: s.place_name, lat: s.lat, lng: s.lng, color: colorOf(s) }));
}
