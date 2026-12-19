'use client';

import { useState, useTransition } from 'react';
import { Check, Plus } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { BUCKET_SUGGESTIONS } from '@/lib/bucket-suggestions';
import { INTERESTS } from '@/lib/interests';
import { addBucketAction } from '@/server/actions/activity';

/** Bucket-list ideas that match the user's interests, one per interest. */
export function Recommendations({ interests, existing }: { interests: string[]; existing: string[] }) {
  const toast = useToast();
  const [added, setAdded] = useState<string[]>(existing);
  const [pending, start] = useTransition();
  // Round-robin through the user's interests, then everything else, until we have four ideas.
  const order = [...interests, ...INTERESTS.map((i) => i.slug).filter((s) => !interests.includes(s))];
  const pools = order.map((slug) => BUCKET_SUGGESTIONS.filter((s) => s.interest === slug && !existing.includes(s.slug)));
  const varietyKey = (s: (typeof BUCKET_SUGGESTIONS)[number]) => s.photo ?? s.interest;
  const picks: (typeof BUCKET_SUGGESTIONS)[number][] = [];
  // Prefer variety: no two cards with the same photo while there are alternatives.
  for (const allowRepeat of [false, true]) {
    for (let round = 0; picks.length < 4 && round < 6; round++) {
      for (const pool of pools.slice(0, Math.max(interests.length, 1) + (round > 0 ? order.length : 0))) {
        const s = pool[round];
        if (!s || picks.includes(s)) continue;
        if (!allowRepeat && picks.some((p) => varietyKey(p) === varietyKey(s))) continue;
        picks.push(s);
        if (picks.length === 4) break;
      }
    }
  }
  if (picks.length === 0) return <p className="text-ink-3">You’ve added all our ideas for your interests. Nice.</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {picks.map((s, i) => {
        const interest = INTERESTS.find((it) => it.slug === s.interest)!;
        const isAdded = added.includes(s.slug);
        return (
          <article key={s.slug} className="flex flex-col justify-between gap-5 border-t border-current py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest">{String(i + 1).padStart(2, '0')} / {interest.label}</p>
                <h3 className="hand mt-3 text-3xl leading-tight uppercase">{s.title}</h3>
              </div>
              <button
                type="button"
                disabled={isAdded || pending}
                aria-label={isAdded ? `${s.title} is on your bucket list` : `Add ${s.title} to your bucket list`}
                onClick={() =>
                  start(async () => {
                    const r = await addBucketAction({ title: s.title, suggestion: s.slug });
                    if (!r.ok) return toast(r.error, { tone: 'error' });
                    setAdded((a) => [...a, s.slug]);
                    toast('Added to your bucket list', { detail: r.earned.length ? `New badge: ${r.earned[0].title}` : undefined });
                  })
                }
                className="btn btn-primary self-start"
              >
                {isAdded ? <Check size={18} strokeWidth={2.5} className="pop-in" aria-hidden="true" /> : <Plus size={18} strokeWidth={2.5} className="icon-spin" aria-hidden="true" />}
              {isAdded ? 'Added' : 'Add to list'}
              </button>
          </article>
        );
      })}
    </div>
  );
}
