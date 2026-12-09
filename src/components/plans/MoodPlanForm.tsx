'use client';

import { useActionState } from 'react';
import { Copy } from 'lucide-react';
import { useSignUpPrompt } from '@/components/shell/SignUpPrompt';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { createPlanAction, type NewPlanState } from '@/server/actions/plans';

/** "Use this plan": copies a mood's template into the person's plans, filled with real places near them. */
export function MoodPlanForm({ mood, date, lat, lng, label = 'Use this plan' }: { mood: string; date: string; lat: number; lng: number; label?: string }) {
  const [state, action] = useActionState<NewPlanState, FormData>(createPlanAction, {});
  const askToJoin = useSignUpPrompt();
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (askToJoin?.('Plan a day with friends')) e.preventDefault();
      }}
      className="flex flex-wrap items-end gap-3"
    >
      <input type="hidden" name="mood" value={mood} />
      <input type="hidden" name="lat" value={lat} />
      <input type="hidden" name="lng" value={lng} />
      <label className="flex flex-col gap-1 text-xs font-semibold text-ink-3">
        Which day?
        <input type="date" name="date" defaultValue={date} className="input !h-11 !w-auto text-sm text-ink" required />
      </label>
      <SubmitButton className="btn btn-primary" pendingText="Finding places…">
        <Copy size={16} aria-hidden="true" /> {label}
      </SubmitButton>
      {state.error ? (
        <p className="field-error w-full" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
