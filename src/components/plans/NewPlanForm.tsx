'use client';

import { useActionState, useState } from 'react';
import { ChevronDown, Map as MapIcon, Sparkles } from 'lucide-react';
import { LocationSearch } from '@/components/explore/LocationSearch';
import { Spinner } from '@/components/ui/Spinner';
import { MOODS, getMood } from '@/lib/moods';
import { toTime } from '@/lib/planner';
import { createPlanAction, type NewPlanState } from '@/server/actions/plans';

const STARTS = Array.from({ length: 35 }, (_, i) => toTime(5 * 60 + i * 30));
const LEGS = [10, 15, 20, 30, 45, 60];
const startOf = (mood: string) => getMood(mood)!.plan.stops[0].time;
const dayName = (d: string) => new Intl.DateTimeFormat('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)).replace(',', '');

/** One part of the sentence people can change: big words on top of the phone's own picker. */
function Blank({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <span className="plan-blank">
      <span aria-hidden="true">
        {text}
        <ChevronDown className="ml-1 inline h-[0.6em] w-[0.6em] align-baseline" strokeWidth={3} />
      </span>
      {children}
    </span>
  );
}

/** Plan a day in one sentence, then fill it with real places or start on an empty map. */
export function NewPlanForm({ date: firstDate, lat, lng, mood: initialMood, near }: { date: string; lat: number; lng: number; mood: string; near: string }) {
  const [state, action, pending] = useActionState<NewPlanState, FormData>(createPlanAction, {});
  const [mood, setMood] = useState(initialMood);
  const [date, setDate] = useState(firstDate);
  const [where, setWhere] = useState({ label: near, lat, lng });
  const [start, setStart] = useState(startOf(initialMood));
  const [maxLeg, setMaxLeg] = useState(15);
  const [choosing, setChoosing] = useState(false);
  const [empty, setEmpty] = useState(false);
  const label = getMood(mood)!.label;
  const lower = label.charAt(0).toLowerCase() + label.slice(1);

  return (
    <form action={action}>
      <input type="hidden" name="lat" value={where.lat} />
      <input type="hidden" name="lng" value={where.lng} />
      <input type="hidden" name="title" value={`A day in ${where.label}`.slice(0, 80)} />
      <p className="plan-sentence">
        A{' '}
        <Blank text={lower}>
          <select
            name="mood"
            aria-label="Kind of day"
            value={mood}
            onChange={(e) => {
              setMood(e.target.value);
              setStart(startOf(e.target.value));
            }}
          >
            {MOODS.map((m) => (
              <option key={m.slug} value={m.slug}>
                {m.label}
              </option>
            ))}
          </select>
        </Blank>{' '}
        on{' '}
        <Blank text={dayName(date)}>
          <input name="date" type="date" required aria-label="Day" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} />
        </Blank>{' '}
        around{' '}
        <Blank text={where.label}>
          <button type="button" aria-expanded={choosing} aria-label={`Around ${where.label}. Change the area`} onClick={() => setChoosing(!choosing)} />
        </Blank>
        , starting at{' '}
        <Blank text={start}>
          <select name="start" aria-label="Start time" value={start} onChange={(e) => setStart(e.target.value)}>
            {[...new Set([...STARTS, start])].sort().map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Blank>
        , with up to{' '}
        <Blank text={`${maxLeg} min`}>
          <select name="maxLeg" aria-label="Longest trip between stops" value={maxLeg} onChange={(e) => setMaxLeg(Number(e.target.value))}>
            {LEGS.map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
        </Blank>{' '}
        between stops.
      </p>

      {choosing ? (
        <div className="mt-5 max-w-md">
          <LocationSearch
            autoFocus
            onPick={(r) => {
              setWhere({ label: r.label.split(',')[0], lat: r.lat, lng: r.lng });
              setChoosing(false);
            }}
          />
        </div>
      ) : null}

      {state.error ? (
        <p className="field-error mt-4" role="alert">
          {state.error}
        </p>
      ) : null}
      <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
        <button className="btn btn-primary btn-lg sm:min-w-[220px]" disabled={pending} aria-busy={pending} onClick={() => setEmpty(false)}>
          {pending && !empty ? (
            <>
              <Spinner /> Finding places
            </>
          ) : (
            <>
              <Sparkles size={18} aria-hidden="true" /> Fill my day
            </>
          )}
        </button>
        <button name="empty" value="1" className="btn btn-lg text-sea-deep hover:bg-sea-soft" disabled={pending} onClick={() => setEmpty(true)}>
          {pending && empty ? <Spinner /> : <MapIcon size={18} aria-hidden="true" />} Start with an empty map
        </button>
      </div>
    </form>
  );
}
