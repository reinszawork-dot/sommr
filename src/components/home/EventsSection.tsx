import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { rowWhen } from '@/components/events/EventCard';
import { SaveButton } from '@/components/common/SaveButton';
import { saveEventAction } from '@/server/actions/activity';
import { EmptyState } from '@/components/ui/EmptyState';
import type { SessionUser } from '@/server/auth';
import { eventsForDashboard } from '@/server/events/service';
import { getCategoryMap } from '@/server/services/categories';
import { categoryLite, interestEventCategories, userLocation } from '@/server/services/context';

export async function EventsSection({ user }: { user: SessionUser }) {
  const loc = userLocation(user);
  const [events, categories] = await Promise.all([
    eventsForDashboard({
      city: loc.city.events ? loc.city.slug : null,
      near: loc.city.events ? null : { lat: loc.lat, lng: loc.lng },
      categories: interestEventCategories(user),
      userId: user.id,
      limit: 8,
    }),
    getCategoryMap(),
  ]);
  if (events.length === 0) {
    return (
      <div className="card" data-reveal="">
        <EmptyState
          icon={CalendarDays}
          title="Nothing listed yet"
          action={
            <Link href="/submit/event" className="btn btn-ghost">
              Know of an event? Suggest it
            </Link>
          }
        >
          We only show events from trusted sources and our team, and none are listed for {loc.city.name} in the next three weeks yet. Check back soon.
        </EmptyState>
      </div>
    );
  }
  return (
    <div className="member-events">
      {events.map((e, i) => (
        <div key={e.id} data-reveal="" style={{ ['--i' as string]: Math.min(i, 5) }}>
          <article className="home-event">
            <Link href={`/events/${e.id}`}>
              <small>{categoryLite(categories.get(e.category_slug))?.label} · {rowWhen(e)}</small>
              <h3>{e.title}</h3>
              {e.venue_name}
            </Link>
            <SaveButton saved={e.saved} onToggle={saveEventAction.bind(null,e.id)} label={e.title} size="sm"/>
          </article>
        </div>
      ))}
    </div>
  );
}

export function EventsSkeleton() {
  return (
    <div className="flex gap-4 overflow-hidden" aria-label="Loading events">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="w-[280px] shrink-0">
          <div className="skeleton aspect-[16/10] !rounded-[18px]" />
          <div className="skeleton mt-3 h-4 w-24" />
          <div className="skeleton mt-2 h-5 w-52" />
        </div>
      ))}
    </div>
  );
}
