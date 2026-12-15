import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowRight, CalendarDays, Map } from 'lucide-react';
import { PaintedTicket } from '@/components/events/PaintedTicket';
import { EventsSkeleton } from '@/components/home/EventsSection';
import { ConfessBanner } from '@/components/confess/ConfessBanner';
import { WordReveal } from '@/components/motion/WordReveal';
import { SiteFooter } from '@/components/shell/SiteFooter';
import { EVENT_CITIES } from '@/lib/cities';
import { seasonState } from '@/lib/season';
import { eventCountsByCity, eventsForDashboard } from '@/server/events/service';
import { getCategoryMap } from '@/server/services/categories';
import { categoryLite } from '@/server/services/context';

/** What Somer does. Copy describes real features only. */
const PILLARS = [
  { href: '/whats-on', title: 'What’s On', script: 'gigs & markets', text: 'Gigs, festivals, markets and summer parties, checked against the ticket sites.' },
  { href: '/explore', title: 'Explore', script: 'beaches & spots', text: 'Beaches, braai spots, markets and viewpoints on a map of real places.' },
  { href: '/register', title: 'Challenges', script: 'daily dares', text: 'A small summer adventure every day and a bigger one each week.' },
  { href: '/register', title: 'My Summer', script: 'your memories', text: 'A bucket list, a photo journal and the memories to show for it.' },
] as const;

export function Welcome() {
  const season = seasonState();
  return (
    <div>
      <main id="main">
        {/* ── The poster: a painted Ibiza-ticket scene with the wordmark across it. ── */}
        <section className="phero bleed-top relative isolate overflow-hidden" aria-labelledby="hero-title">
          <div className="phero-art absolute inset-x-0 bottom-0 -z-10 h-[62%] sm:h-full" aria-hidden="true">
            <Image src="/art/painted/hero.webp" alt="" fill priority sizes="100vw" className="object-cover object-[22%_100%] sm:object-center" />
          </div>
          <div className="relative mx-auto flex min-h-[min(100svh,860px)] max-w-[1320px] flex-col items-center px-4 pb-[58vh] pt-[calc(var(--top-h)+2rem)] text-center text-cream sm:min-h-[min(92vh,880px)] sm:justify-center sm:pb-16 sm:pt-[calc(var(--top-h)+1rem)]">
            <h1 id="hero-title" className="relative">
              <span className="phero-word block" aria-label="Somer">
                {'SOMER'.split('').map((ch, i) => (
                  <span key={i} className="wordmark-letter" style={{ ['--i' as string]: i }} aria-hidden="true">
                    {ch}
                  </span>
                ))}
              </span>
              <span className="script hero-line phero-script block">make this summer count</span>
            </h1>
            <p className="hero-line hand mt-3 max-w-[40rem] text-balance text-ink text-[0.95rem] uppercase tracking-[0.2em] sm:text-[1.3rem]" style={{ animationDelay: '1250ms' }}>
              South Africa’s summer, all in one place
            </p>
            <div className="hero-line mt-7 flex flex-wrap justify-center gap-3" style={{ animationDelay: '1400ms' }}>
              <Link href="/register" className="group btn btn-lg btn-teal" data-magnetic="">
                <span>Start your summer</span>
                <ArrowRight size={18} className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link href="/whats-on" className="btn btn-lg btn-lemon" data-magnetic="0.2">
                <span>See what’s on</span>
              </Link>
            </div>
          </div>
          <p className="hero-stamp phero-stamp hand" aria-label={season.phase === 'before' ? `${season.daysUntil} days to summer` : `Day ${season.day} of summer`}>
            {season.phase === 'before' ? (
              <>
                <b>{season.daysUntil}</b>days to summer
              </>
            ) : (
              <>
                Day<b>{season.day}</b>of summer
              </>
            )}
          </p>
        </section>

        {/* ── Real upcoming events, as painted tickets ── */}
        <section aria-labelledby="coming-up" className="mx-auto max-w-[1240px] px-5 pb-10 pt-20 sm:px-8 lg:pt-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="coming-up" className="poster-h2">
              <WordReveal trigger="scroll">Coming up</WordReveal>
              <span className="script">this summer</span>
            </h2>
            <Link href="/whats-on" className="btn btn-ghost">
              <CalendarDays size={16} aria-hidden="true" />
              <span>All events</span>
            </Link>
          </div>
          <div className="mt-9">
            <Suspense fallback={<EventsSkeleton />}>
              <ComingUp />
            </Suspense>
          </div>
          <ConfessBanner className="mt-12" />
        </section>

        {/* ── What Somer does, on a screen-printed surf poster ── */}
        <section aria-labelledby="pillars" className="relative isolate mt-10 overflow-hidden bg-sea-deep text-cream">
          <div className="absolute inset-x-0 bottom-0 -z-10 h-[16rem] [mask-image:linear-gradient(transparent,#000_45%)] sm:h-[22rem]" aria-hidden="true">
            <Image src="/art/painted/band-surf.webp" alt="" fill sizes="100vw" className="object-cover object-bottom" />
          </div>
          <div className="mx-auto max-w-[1240px] px-5 pb-56 pt-16 sm:px-8 sm:pb-72 lg:pt-24">
            <h2 id="pillars" className="poster-h2 poster-h2-light">
              <WordReveal trigger="scroll">All of summer</WordReveal>
              <span className="script">in one place</span>
            </h2>
            <ul className="mt-10 grid grid-cols-2 border-t-[3px] border-cream lg:grid-cols-4">
              {PILLARS.map((p, i) => (
                <li key={p.title} data-reveal="" style={{ ['--i' as string]: i }} className="group relative border-b-[3px] border-cream/35 py-6 pr-4 lg:border-b-0 lg:border-r-[3px] lg:pr-6 lg:last:border-r-0 [&:not(:first-child)]:lg:pl-6">
                  <h3 className="hand text-[2.3rem] uppercase leading-[0.9] sm:text-[3.2rem]">
                    <Link href={p.href} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-lemon">
                      {p.title}
                    </Link>
                  </h3>
                  <p className="script mt-1 text-[1.9rem] leading-none text-lemon">{p.script}</p>
                  <p className="mt-3 max-w-[17rem] leading-relaxed">{p.text}</p>
                </li>
              ))}
            </ul>
          </div>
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
            <PaintedTicket event={e} category={categoryLite(categories.get(e.category_slug))} index={i} />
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
