'use client';

import { useRouter } from 'next/navigation';
import { useId, useRef, useState } from 'react';
import { CalendarPlus, Plus, Route, X } from 'lucide-react';
import { useSignUpPrompt } from '@/components/shell/SignUpPrompt';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { MAX_STOPS, bestFit, insertStop } from '@/lib/planner';
import { addToPlanAction } from '@/server/actions/plans';
import { stopFrom, stopName, type Candidate, type PlanStopView } from './types';
import { minutesLabel } from './useLegs';

interface MyPlan {
  id: string;
  title: string;
  date: string | null;
  stops: PlanStopView[];
}

type Item = Exclude<Candidate, { type: 'pin' | 'event' }> | (Omit<Extract<Candidate, { type: 'event' }>, 'lat' | 'lng'> & { lat: number | null; lng: number | null; firstDay: string; lastDay: string });

const shortDay = (d: string) => new Intl.DateTimeFormat('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)).replace(',', '');

/** "Add to plan" on a place or an event: choose a day and see where it fits best, then adjust if you like. */
export function AddToPlan({ item, area, className = 'btn btn-ghost' }: { item: Item; area: string | null; className?: string }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const toast = useToast();
  const router = useRouter();
  const askToJoin = useSignUpPrompt();
  const [plans, setPlans] = useState<MyPlan[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const has = (p: MyPlan) => p.stops.some((s) => (item.type === 'place' ? s.place_id === item.id : s.event_id === item.id));
  const open = async () => {
    if (askToJoin?.('Plan a day with friends')) return;
    dialog.current?.showModal();
    setPlans(null);
    setError(null);
    setSlot(null);
    try {
      const r = await fetch('/api/plans/mine');
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      // An event only fits a plan on one of its days.
      const list = (d.plans as MyPlan[]).filter((p) => item.type === 'place' || (p.date && p.date >= item.firstDay && p.date <= item.lastDay));
      setPlans(list);
      setChosen(list.find((p) => p.stops.length < MAX_STOPS && !has(p))?.id ?? null);
    } catch {
      setError('Couldn’t load your plans. Close this and try again.');
    }
  };

  const plan = plans?.find((p) => p.id === chosen);
  const point = { lat: item.lat, lng: item.lng };
  const fit = plan ? bestFit(plan.stops, point) : null;
  // An event with a start time goes where that time falls.
  const time = item.type === 'event' && (!plan?.date || plan.date === item.firstDay) ? item.time : null;
  const index = slot ?? fit?.index ?? 0;
  const draft = { ...stopFrom({ ...item, lat: 0, lng: 0 } as Candidate), ...point, start_time: time, locked: time != null };
  const after = plan ? insertStop(plan.stops, draft, index) : [draft];
  const spot = after.findIndex((s) => s.id === draft.id);
  const blocked = plan ? (has(plan) ? 'It’s already in this plan.' : plan.stops.length >= MAX_STOPS ? 'This plan is full.' : null) : null;

  const save = async (form: FormData) => {
    setSaving(true);
    const r = await addToPlanAction(plan?.id ?? null, item.type === 'place' ? { placeId: item.id } : { eventId: item.id }, {
      index: plan ? index : 0,
      title: String(form.get('title') ?? ''),
      date: String(form.get('date') ?? '') || null,
    }).catch(() => ({ ok: false as const, error: 'That didn’t save. Check your connection and try again.' }));
    setSaving(false);
    if (!r.ok) return setError(r.error);
    dialog.current?.close();
    toast(plan ? `Added to ${plan.title}` : 'New plan started', { detail: `Stop ${spot + 1}${after[spot].start_time ? `, ${after[spot].start_time}` : ''}` });
    if (!plan) router.push(`/plans/${r.id}`);
  };

  return (
    <>
      <button type="button" onClick={open} className={className}>
        <CalendarPlus size={17} aria-hidden="true" /> Add to plan
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`${id}-t`}
        className="plan-dialog"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <form
          className="flex max-h-[86dvh] flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            void save(new FormData(e.currentTarget));
          }}
        >
          <div className="flex items-start gap-3 px-5 pt-5">
            <div className="min-w-0 flex-1">
              <h2 id={`${id}-t`} className="display text-[1.6rem]">
                Where does it fit?
              </h2>
              <p className="truncate text-sm text-ink-3">{item.name}</p>
            </div>
            <button type="button" onClick={() => dialog.current?.close()} className="grid h-10 w-10 place-items-center rounded-full hover:bg-sand" aria-label="Close">
              <X size={19} aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
            {!plans && !error ? (
              <p className="flex items-center gap-2 py-8 text-sm text-ink-3" role="status">
                <Spinner /> Loading your plans
              </p>
            ) : null}
            {plans ? (
              <>
                <div className="scroller -mx-5 mt-3 !gap-2 px-5 pb-2" role="group" aria-label="Your plans">
                  {plans.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="chip !h-auto !flex-col !items-start !gap-0 !rounded-2xl !py-2 text-left"
                      aria-pressed={chosen === p.id}
                      onClick={() => {
                        setChosen(p.id);
                        setSlot(null);
                        setError(null);
                      }}
                    >
                      <span className="max-w-[190px] truncate font-bold">{p.title}</span>
                      <span className="text-xs opacity-85">{p.date ? shortDay(p.date) : 'No day yet'}</span>
                    </button>
                  ))}
                  <button type="button" className="chip !h-auto min-h-11 !rounded-2xl" aria-pressed={!chosen} onClick={() => setChosen(null)}>
                    <Plus size={16} aria-hidden="true" /> New plan
                  </button>
                </div>

                {!plan ? (
                  <div className="mt-3 space-y-3">
                    <label className="block text-sm font-bold">
                      Call it
                      <input name="title" required maxLength={80} defaultValue={area ? `A day in ${area}` : 'A summer day'} className="input mt-1" />
                    </label>
                    <label className="block text-sm font-bold">
                      Which day?
                      <input
                        name="date"
                        type="date"
                        required={item.type === 'event'}
                        defaultValue={item.type === 'event' ? item.firstDay : ''}
                        min={item.type === 'event' ? item.firstDay : undefined}
                        max={item.type === 'event' ? item.lastDay : undefined}
                        className="input mt-1 !w-auto"
                      />
                    </label>
                  </div>
                ) : blocked ? (
                  <p className="py-6 text-sm font-semibold text-ink-2">{blocked}</p>
                ) : (
                  <ol className="mt-3" aria-label="The day">
                    {Array.from({ length: plan.stops.length + 1 }, (_, i) => (
                      <li key={i}>
                        {time ? (
                          spot === i ? (
                            <span className="plan-slot" data-on="">
                              {item.name} starts at {time}
                            </span>
                          ) : null
                        ) : (
                          <button type="button" className="plan-slot" data-on={index === i ? '' : undefined} aria-pressed={index === i} onClick={() => setSlot(i)}>
                            {index === i ? (
                              <>
                                <Route size={16} aria-hidden="true" />
                                {i === fit!.index ? (plan.stops.length ? `Best fit${fit!.minutes ? `, adds ${minutesLabel(fit!.minutes)}` : ', on the way'}` : 'First stop') : 'Put it here'}
                              </>
                            ) : (
                              <>
                                <Plus size={14} aria-hidden="true" />
                                <span className="sr-only">Put it {i === 0 ? 'first' : `after ${stopName(plan.stops[i - 1])}`}</span>
                              </>
                            )}
                          </button>
                        )}
                        {plan.stops[i] ? (
                          <p className="flex items-center gap-3 py-1.5">
                            <mark className="mark w-[3.6rem] shrink-0 text-center">{plan.stops[i].start_time ?? 'Any'}</mark>
                            <span className="truncate font-bold">{stopName(plan.stops[i])}</span>
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                )}
              </>
            ) : null}
            {error ? (
              <p className="field-error mt-3" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          {plans && !blocked ? (
            <div className="pb-safe border-t border-line px-5 pt-3">
              <button className="btn btn-primary mb-4 w-full" disabled={saving}>
                {saving ? <Spinner /> : null}
                {plan ? `Add as stop ${spot + 1}${after[spot].start_time ? `, ${after[spot].start_time}` : ''}` : 'Start this plan'}
              </button>
            </div>
          ) : null}
        </form>
      </dialog>
    </>
  );
}
