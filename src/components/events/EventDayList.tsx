import { EventRowItem } from '@/components/events/EventCard';
import { dateKey, formatLongDate, relativeDay } from '@/lib/time';
import type { EventRow } from '@/server/events/service';
import type { Category } from '@/server/services/categories';
import { categoryLite } from '@/server/services/context';

/** Events grouped by South African calendar day, with sticky day headings. */
/** `from` is the first day shown: events already running are listed under it (default today). */
export function EventDayList({ events, categories, showDistance = false, from = dateKey(), returnTo }: { events: EventRow[]; categories: Category[]; showDistance?: boolean; from?: string; returnTo?: string }) {
  const catMap = new Map(categories.map((c) => [c.slug, c]));
  const groups = new Map<string, EventRow[]>();
  for (const e of events) {
    const key = dateKey(e.starts_at) < from ? 'ongoing' : dateKey(e.starts_at);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  // Count down the whole list, across days, so ticket colourways never repeat next to each other.
  let n = 0;
  return (
    <div className="space-y-10">
      {[...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, list]) => {
        const d = new Date(`${key}T12:00:00+02:00`);
        return (
          <section key={key} aria-labelledby={`day-${key}`}>
            <h2 id={`day-${key}`} className="day-rule sticky top-[calc(var(--top-h)+6px)] z-10 -mx-1 mb-4 flex items-baseline gap-3 bg-cream px-1 py-2">
              {key === 'ongoing' ? (
                <span className="hand text-[1.6rem] uppercase">Ongoing · check session dates</span>
              ) : ['Today', 'Tomorrow'].includes(relativeDay(d)) ? (
                <>
                  <span className="hand text-[1.6rem] uppercase tracking-[0.1em]">{relativeDay(d)}</span>
                  <span className="text-sm text-ink-3">{formatLongDate(d)}</span>
                </>
              ) : (
                <span className="hand text-[1.6rem] uppercase tracking-[0.1em]">{formatLongDate(d)}</span>
              )}
            </h2>
            <div className="space-y-7">
              {list.map((e, i) => (
                <div key={e.id} id={returnTo ? `event-${e.id}` : undefined} className="scroll-mt-[calc(var(--top-h)+4rem)]" data-reveal={returnTo ? undefined : ''} style={{ ['--i' as string]: Math.min(i, 5) }}>
                  <EventRowItem event={e} category={categoryLite(catMap.get(e.category_slug))} showDistance={showDistance} index={n++} returnTo={returnTo} />
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
