'use client';

import { useActionState, useState } from 'react';
import { CircleAlert, PartyPopper } from 'lucide-react';
import { CITIES } from '@/lib/cities';
import { CONFESSION_MAX } from '@/lib/confessions';
import { submitConfessionAction, type ConfessState } from '@/server/actions/confess';
import { SubmitButton } from '@/components/ui/SubmitButton';

const TOWNS = [...CITIES].sort((a, b) => a.name.localeCompare(b.name));

export function ConfessForm() {
  const [state, action] = useActionState<ConfessState, FormData>(submitConfessionAction, {});
  const [count, setCount] = useState(0);
  const [dismissed, setDismissed] = useState<ConfessState | null>(null);

  if (state.ok && state !== dismissed) {
    return (
      <div role="status" className="card p-6 text-center">
        <PartyPopper size={28} className="mx-auto text-sun-deep" aria-hidden="true" />
        <p className="display mt-3 text-3xl">Got it. Your secret is safe.</p>
        <p className="mt-2 text-sm text-ink-3">We read every one. The best ones get posted on @mysomer, with no names.</p>
        <button type="button" className="btn btn-ghost mt-5" onClick={() => { setDismissed(state); setCount(0); }}>Confess another</button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      {state.error ? (
        <div role="alert" className="flex items-start gap-2.5 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{state.error}</span>
        </div>
      ) : null}
      <div>
        <label htmlFor="c-body" className="field-label">Your summer confession</label>
        <textarea
          id="c-body"
          name="body"
          className="textarea"
          rows={6}
          required
          minLength={20}
          maxLength={CONFESSION_MAX}
          placeholder="I told my mom I was at a friend’s braai but I was actually at…"
          onChange={(e) => setCount(e.target.value.length)}
          aria-describedby="c-count"
        />
        <p id="c-count" className="field-hint text-right">{count}/{CONFESSION_MAX}</p>
      </div>
      <div>
        <label htmlFor="c-city" className="field-label">Where did it happen? <span className="font-normal text-ink-3">(optional)</span></label>
        <select id="c-city" name="city" className="select" defaultValue="">
          <option value="">Rather not say</option>
          {TOWNS.map((c) => <option key={c.slug}>{c.name}</option>)}
        </select>
      </div>
      {/* Honeypot for bots: hidden from people and screen readers. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="rules" required className="mt-1" />
        <span>No names, no tags, nothing illegal or explicit. I get that Somer may post it on Instagram, anonymously.</span>
      </label>
      <SubmitButton className="btn btn-primary btn-lg w-full" pendingText="Sending">Send anonymously</SubmitButton>
    </form>
  );
}
