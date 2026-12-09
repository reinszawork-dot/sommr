'use client';

import { useActionState, useState } from 'react';
import { Check } from 'lucide-react';
import { CategoryIcon } from '@/components/ui/Icon';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { inkOn } from '@/lib/colors';
import { MOODS } from '@/lib/moods';
import { createPlanAction, type NewPlanState } from '@/server/actions/plans';

/** Name the day and pick a date; optionally start from an idea, filled with real places nearby. */
export function NewPlanForm({ date, lat, lng, mood: initialMood, near }: { date: string; lat: number; lng: number; mood: string | null; near: string }) {
  const [state, action] = useActionState<NewPlanState, FormData>(createPlanAction, {});
  const [mood, setMood] = useState<string>(initialMood ?? '');
  return (
    <form action={action} className="card max-w-xl space-y-6 p-6 sm:p-8">
      <input type="hidden" name="lat" value={lat} />
      <input type="hidden" name="lng" value={lng} />
      <input type="hidden" name="mood" value={mood} />
      <fieldset>
        <legend className="text-sm font-bold">Start from</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="chip" aria-pressed={!mood} onClick={() => setMood('')}>
            A blank day
          </button>
          {MOODS.map((m) => (
            <button
              key={m.slug}
              type="button"
              className="mood-chip"
              aria-pressed={mood === m.slug}
              style={{ '--mood': m.color, '--mood-ink': inkOn(m.color) } as React.CSSProperties}
              onClick={() => setMood(m.slug)}
            >
              {mood === m.slug ? <Check size={15} aria-hidden="true" /> : <CategoryIcon name={m.icon} size={15} strokeWidth={2.2} />}
              {m.label}
            </button>
          ))}
        </div>
        {mood ? (
          <p className="mt-2 text-sm text-ink-3">
            {MOODS.find((m) => m.slug === mood)?.plan.summary} We’ll pick real places near {near}; you can change any of them.
          </p>
        ) : null}
      </fieldset>
      {!mood ? (
        <label className="block">
          <span className="text-sm font-bold">Call it</span>
          <input name="title" required maxLength={80} placeholder="e.g. Saturday in Muizenberg" className="input mt-1.5" />
        </label>
      ) : null}
      <label className="block">
        <span className="text-sm font-bold">Which day?</span>
        <input name="date" type="date" defaultValue={date} className="input mt-1.5 !w-auto" />
      </label>
      {state.error ? (
        <p className="field-error" role="alert">
          {state.error}
        </p>
      ) : null}
      <SubmitButton pendingText={mood ? 'Finding places…' : 'Creating…'}>Create the plan</SubmitButton>
    </form>
  );
}
