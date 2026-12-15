import { EventRowItem } from '@/components/events/EventCard';
import { dateKey, formatLongDate, relativeDay } from '@/lib/time';
import type { EventRow } from '@/server/events/service';
import type { Category } from '@/server/services/categories';
import { categoryLite } from '@/server/services/context';

/** Events grouped by South African calendar day, with sticky day headings. */
/** `from` is the first day shown: events already running are listed under it (default today). */
export function EventDayList({ events, categories, showDistance = false, from = dateKey() }: { events: EventRow[]; categories: Category[]; showDistance?: boolean; from?: string }) {
  const catMap = new Map(categories.map((c) => [c.slug, c]));
  const groups = new Map<string, EventRow[]>();
  for (const e of events) {
    const key = dateKey(e.starts_at) < from ? from : dateKey(e.starts_at);
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return (
    <div className="space-y-10">
      {[...groups.entries()].map(([key, list]) => {
        const d = new Date(`${key}T12:00:00+02:00`);
        return (
          <section key={key} aria-labelledby={`day-${key}`}>
            <h2 id={`day-${key}`} className="sticky top-[calc(var(--top-h)+6px)] z-10 -mx-1 mb-3 flex items-baseline gap-3 bg-cream px-1 py-2">
              {['Today', 'Tomorrow'].includes(relativeDay(d)) ? (
                <>
                  <span className="display text-[1.8rem]">{relativeDay(d)}</span>
                  <span className="text-sm text-ink-3">{formatLongDate(d)}</span>
                </>
              ) : (
                <span className="display text-[1.8rem]">{formatLongDate(d)}</span>
              )}
            </h2>
            <div className="space-y-3">
              {list.map((e, i) => (
                <div key={e.id} data-reveal="" style={{ ['--i' as string]: Math.min(i, 5) }}>
                  <EventRowItem event={e} category={categoryLite(catMap.get(e.category_slug))} showDistance={showDistance} />
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
