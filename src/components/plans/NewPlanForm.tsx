'use client';

import { useActionState, useState } from 'react';
import { MapPin, Map as MapIcon, Sparkles } from 'lucide-react';
import { LocationSearch } from '@/components/explore/LocationSearch';
import { Spinner } from '@/components/ui/Spinner';
import { MOODS, getMood } from '@/lib/moods';
import { toTime } from '@/lib/planner';
import { createPlanAction, type NewPlanState } from '@/server/actions/plans';

const STARTS = Array.from({ length: 35 }, (_, i) => toTime(5 * 60 + i * 30));
const LEGS = [10, 15, 20, 30, 45, 60];
const startOf = (mood: string) => getMood(mood)!.plan.stops[0].time;
export function NewPlanForm({ date: firstDate, lat, lng, mood: initialMood, near }: { date: string; lat: number; lng: number; mood: string; near: string }) {
  const [state, action, pending] = useActionState<NewPlanState, FormData>(createPlanAction, {});
  const [mood, setMood] = useState(initialMood);
  const [date, setDate] = useState(firstDate);
  const [where, setWhere] = useState({ label: near, lat, lng });
  const [start, setStart] = useState(startOf(initialMood));
  const [maxLeg, setMaxLeg] = useState(15);
  const [choosing, setChoosing] = useState(false);
  const [empty, setEmpty] = useState(false);

  return (
    <form action={action}>
      <input type="hidden" name="lat" value={where.lat} />
      <input type="hidden" name="lng" value={where.lng} />
      <input type="hidden" name="title" value={`A day in ${where.label}`.slice(0, 80)} />
      <div className="plan-inputs">
        <label className="full">Kind of day
          <select className="select" name="mood" value={mood} onChange={e => {
            setMood(e.target.value);
            setStart(startOf(e.target.value));
          }}>
            {MOODS.map(m => <option key={m.slug} value={m.slug}>{m.label}</option>)}
          </select>
        </label>
        <label>Day
          <input className="input" name="date" type="date" required value={date} onChange={e => setDate(e.target.value)} />
        </label>
        <label>Start time
          <select className="select" name="start" value={start} onChange={e => setStart(e.target.value)}>
            {[...new Set([...STARTS, start])].sort().map(t => <option key={t}>{t}</option>)}
          </select>
        </label>
        <label className="full">Longest trip between stops
          <select className="select" name="maxLeg" value={maxLeg} onChange={e => setMaxLeg(Number(e.target.value))}>
            {LEGS.map(n => <option key={n} value={n}>{n} minutes</option>)}
          </select>
        </label>
        <button type="button" className="full" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
          <MapPin size={19} /> {where.label} <span>{choosing ? 'Close' : 'Change area'}</span>
        </button>
      </div>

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
      <div className="mt-6 grid gap-2">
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
