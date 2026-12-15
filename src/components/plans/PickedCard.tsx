'use client';

import { useState } from 'react';
import Link from 'next/link';
import { MapPin, Plus, X } from 'lucide-react';
import { CategoryGlyph, type CategoryLite } from '@/components/common/CategoryGlyph';
import { minutesLabel } from './useLegs';
import { stopName, type Candidate, type PlanStopView } from './types';

/** What was tapped on the map, and where it would go in the day. Best fit is chosen, but any gap can be. */
export function PickedCard({
  picked,
  category,
  stops,
  fit,
  action,
  fixed,
  full,
  onAdd,
  onClose,
}: {
  picked: Candidate;
  category: CategoryLite | undefined;
  stops: PlanStopView[];
  fit: { index: number; minutes: number };
  action: string;
  /** The gap or stop was already chosen in the panel. */
  fixed: string | null;
  full: boolean;
  onAdd: (c: Candidate, index: number) => void;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(fit.index);
  const [name, setName] = useState('');
  const pin = picked.type === 'pin';
  const time = picked.type === 'event' ? picked.time : null;
  const gap = (i: number) => (i === 0 ? `Before ${stopName(stops[0])}` : `After ${stopName(stops[i - 1])}`);

  return (
    <form
      className="plan-panel absolute inset-x-3 bottom-8 z-10 rounded-[22px] bg-paper p-3.5 shadow-[var(--shadow-float)] lg:bottom-6 lg:left-auto lg:right-16 lg:w-[400px]"
      aria-label={pin ? 'New pin' : picked.name}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
      onSubmit={(e) => {
        e.preventDefault();
        onAdd(pin ? { ...picked, name: name.trim() || 'Our spot' } : picked, index);
      }}
    >
      <div className="flex items-center gap-3">
        {pin ? (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pink-deep text-cream" aria-hidden="true">
            <MapPin size={20} />
          </span>
        ) : (
          <CategoryGlyph category={category} size={44} />
        )}
        <div className="min-w-0 flex-1">
          {pin ? (
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Name this spot" aria-label="Name this spot" className="input !h-11" />
          ) : (
            <>
              <Link href={picked.type === 'event' ? `/events/${picked.id}` : `/places/${picked.id}`} className="block truncate text-[1.05rem] font-extrabold leading-tight underline-offset-2 hover:underline">
                {picked.name}
              </Link>
              <p className="truncate text-[13px] text-ink-3">{[category?.label, picked.type === 'place' ? picked.suburb : time ? `starts ${time}` : 'event that day'].filter(Boolean).join(' · ')}</p>
            </>
          )}
        </div>
        <button type="button" onClick={onClose} className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-sand" aria-label="Close">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 flex items-center gap-2">
        {full ? (
          <p className="flex-1 text-sm text-ink-3">This day is full. Remove a stop first.</p>
        ) : (
          <>
            {fixed || time || !stops.length ? (
              <p className="min-w-0 flex-1 truncate text-sm font-semibold text-sea-deep">{fixed ?? (time ? `Goes in at ${time}` : 'Your first stop')}</p>
            ) : (
              <label className="min-w-0 flex-1">
                <span className="sr-only">Where in the day</span>
                <select value={index} onChange={(e) => setIndex(Number(e.target.value))} className="select !h-11 !text-sm font-semibold">
                  {[...stops, null].map((_, i) => (
                    <option key={i} value={i}>
                      {gap(i)}
                      {i === fit.index ? ` (best fit${fit.minutes ? `, adds ${minutesLabel(fit.minutes)}` : ''})` : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button className="btn btn-primary shrink-0">
              <Plus size={17} aria-hidden="true" /> {action}
            </button>
          </>
        )}
      </div>
    </form>
  );
}
