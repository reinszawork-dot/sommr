import { CoastalPicks } from './CoastalPicks';
import Link from 'next/link';
import { Suspense } from 'react';
import { CalendarDays, Map } from 'lucide-react';
import { rowWhen } from '@/components/events/EventCard';
import { SaveButton } from '@/components/common/SaveButton';
import { saveEventAction } from '@/server/actions/activity';
import { EventsSkeleton } from '@/components/home/EventsSection';
import { ConfessBanner } from '@/components/confess/ConfessBanner';
import { WordReveal } from '@/components/motion/WordReveal';
import { SiteFooter } from '@/components/shell/SiteFooter';
import { EVENT_CITIES } from '@/lib/cities';
import { eventCountsByCity, eventsForDashboard } from '@/server/events/service';
import { getCategoryMap } from '@/server/services/categories';
import { categoryLite } from '@/server/services/context';

export function Welcome() {
  return (
    <div>
      <main id="main">
        <CoastalPicks />
        <section aria-labelledby="coming-up" className="mx-auto max-w-[1240px] px-5 pb-10 pt-9 sm:px-8 lg:pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="coming-up" className="poster-h2">
              <WordReveal trigger="scroll">Coming up</WordReveal>
              
            </h2>
            <Link href="/whats-on" className="btn btn-ghost">
              <CalendarDays size={16} aria-hidden="true" />
              <span>All events</span>
            </Link>
          </div>
          <div className="mt-5">
            <Suspense fallback={<EventsSkeleton />}>
              <ComingUp />
            </Suspense>
          </div>
          <ConfessBanner className="mt-12" />
        </section>

      </main>
      <SiteFooter />
    </div>
  );
}

/**
 * Real upcoming events for visitors, featured first, so the first visit shows what
 * Somer actually has instead of only asking people to sign up. Nothing is shown
 * as an event unless it is published in the database.
 */
async function ComingUp() {
  const [events, categories, counts] = await Promise.all([
    eventsForDashboard({ city: null, near: null, categories: [], userId: null, limit: 8 }),
    getCategoryMap(),
    eventCountsByCity(),
  ]);
  const cities = EVENT_CITIES.filter((c) => (counts[c.slug] ?? 0) > 0);

  if (events.length === 0) {
    return (
      <div className="card flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl leading-relaxed text-ink-2">
          We only list events from trusted sources, and none are listed for the next three weeks yet. In the meantime, find beaches, markets and viewpoints on the map.
        </p>
        <Link href="/explore" className="btn btn-primary">
          <Map size={16} aria-hidden="true" />
          <span>Explore the map</span>
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-7">
        {events.slice(0, 4).map((e, i) => (
          <div key={e.id} data-reveal="" style={{ ['--i' as string]: Math.min(i, 4) }}>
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
      <nav aria-label="Events by city" className="mt-8 flex flex-wrap items-center gap-2">
        {cities.map((c) => (
          <Link key={c.slug} href={`/whats-on?city=${c.slug}`} className="chip">
            {c.name} <span className="text-ink-3">{counts[c.slug]}</span>
          </Link>
        ))}
        <Link href="/explore" className="chip">
          <Map size={14} aria-hidden="true" /> Places on the map
        </Link>
      </nav>
    </>
  );
}
