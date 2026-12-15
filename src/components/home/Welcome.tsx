import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowRight, CalendarDays, Map } from 'lucide-react';
import { EventCard } from '@/components/events/EventCard';
import { EventsSkeleton } from '@/components/home/EventsSection';
import { ConfessBanner } from '@/components/confess/ConfessBanner';
import { Photo } from '@/components/ui/Photo';
import { WordReveal } from '@/components/motion/WordReveal';
import { Camper, CurlWave, DiscoBall, Hibiscus, Palm, Protea, Sparkle, Stamp, Sun, Surfboard, Swash, TableMountain, WaveBand } from '@/components/brand/Art';
import { SiteFooter } from '@/components/shell/SiteFooter';
import { EVENT_CITIES } from '@/lib/cities';
import { MOODS } from '@/lib/moods';
import { seasonState } from '@/lib/season';
import { eventCountsByCity, eventsForDashboard } from '@/server/events/service';
import { getCategoryMap } from '@/server/services/categories';
import { categoryLite } from '@/server/services/context';

/** What Somer does, one poster per part of the app. Copy describes real features only. */
const PILLARS = [
  { href: '/whats-on', title: 'What’s On', text: 'Gigs, festivals, markets and summer parties, checked against the ticket sites.', art: 'disco' },
  { href: '/explore', title: 'Explore', text: 'Beaches, braai spots, markets and viewpoints on a map of real places.', art: 'protea' },
  { href: '/register', title: 'Challenges', text: 'A small summer adventure every day and a bigger one each week.', art: 'board' },
  { href: '/register', title: 'My Summer', text: 'A bucket list, a photo journal and the memories to show for it.', art: 'camper' },
] as const;

function PillarArt({ art }: { art: (typeof PILLARS)[number]['art'] }) {
  if (art === 'disco') return <DiscoBall className="h-24 w-24" />;
  if (art === 'protea') return <Protea className="h-24 w-24" />;
  if (art === 'board') return <Surfboard className="h-24 rotate-[24deg]" board="var(--color-lemon)" stripe="var(--color-pink)" />;
  return <Camper className="h-20 w-32" body="var(--color-coral)" belt="var(--color-lemon)" />;
}

/** Torn-photo tilt per mood card, so the collage looks pinned up by hand. */
const TILTS = ['-rotate-3', 'rotate-2', '-rotate-1', 'rotate-3', '-rotate-2', 'rotate-1'];

export function Welcome() {
  const season = seasonState();
  const day = season.phase === 'before' ? `${season.daysUntil} DAYS TO SUMMER • ` : `DAY ${season.day} OF SUMMER • `;
  return (
    <div>
      <main id="main">
        {/* ── The poster: the sun comes up behind the wordmark, the coast fills in around it. ── */}
        <section className="hero relative overflow-hidden" aria-labelledby="hero-title">
          <div className="hero-sky absolute inset-0 -z-10" aria-hidden="true">
            <Sun className="hero-sun absolute left-1/2 top-[6%] w-[118vw] max-w-[640px] -translate-x-1/2 sm:top-[2%] sm:w-[52vw]" stripe="var(--color-coral)" />
            <TableMountain className="hero-in absolute bottom-[25%] right-[-18%] w-[110vw] max-w-[720px] [--d:500ms] sm:bottom-[24%] sm:right-[6%] sm:w-[50vw]" back="var(--color-sea-deep)" front="var(--color-jungle)" />
            <div className="absolute inset-x-0 bottom-0 h-[27%] bg-sea" />
            <WaveBand className="absolute inset-x-0 bottom-[26.8%] h-8 w-full sm:h-12" fill="var(--color-sea)" crest="var(--color-sea-deep)" />
            <div className="absolute inset-x-0 bottom-0 h-[9%] bg-lemon [clip-path:polygon(0_40%,8%_20%,20%_34%,34%_10%,50%_28%,64%_8%,78%_26%,90%_12%,100%_30%,100%_100%,0_100%)]" />
            <CurlWave className="hero-in absolute bottom-[4%] left-[14%] w-[56vw] max-w-[440px] [--d:700ms] [--x:-40px] sm:left-[18%] sm:w-[28vw]" />
            <Camper className="hero-drive absolute bottom-[11%] right-[6%] w-[46vw] max-w-[360px] sm:right-[14%] sm:w-[22vw]" body="var(--color-coral)" belt="var(--color-lemon)" />
            <Palm className="hero-in absolute -left-[34%] bottom-[2%] h-[44%] [--d:300ms] [--x:-60px] sm:-left-[3%] sm:h-[84%]" />
            <Palm className="hero-in absolute -right-[34%] bottom-[3%] h-[38%] -scale-x-100 [--d:420ms] [--x:60px] sm:-right-[3%] sm:h-[76%]" leaf="var(--color-sea-deep)" leafBack="var(--color-jungle)" />
            <Hibiscus className="hero-in absolute -bottom-[3%] -left-[10%] w-[44vw] max-w-[300px] [--d:650ms] [--x:-30px] sm:left-[2%] sm:w-[18vw]" />
            <Hibiscus className="hero-in absolute -right-[6%] bottom-[30%] hidden w-[12vw] max-w-[180px] [--d:800ms] lg:block" petal="var(--color-coral)" deep="var(--color-brick)" turn={40} leaves={false} />
            <Sparkle className="art-twinkle absolute left-[22%] top-[22%] w-7" />
            <Sparkle className="art-twinkle absolute right-[24%] top-[40%] w-5 [animation-delay:1.3s]" fill="var(--color-pink)" />
          </div>

          <div className="relative mx-auto flex min-h-[min(100svh,900px)] max-w-[1320px] flex-col items-center px-4 pb-[46vh] pt-10 text-center sm:min-h-[min(96vh,880px)] sm:pb-[30vh] sm:pt-14">
            <Stamp className="hero-stamp absolute bottom-[38%] left-3 w-[84px] sm:bottom-auto sm:left-auto sm:right-[8%] sm:top-10 sm:w-[150px]" text={`${day}${day}`.slice(0, 60)} ink="var(--color-pink-deep)" paper="var(--color-cream)" spin center={<path d="M0-22v8M0 14v8M-22 0h8M14 0h8M-15-15l5 5M10 10l5 5M-15 15l5-5M10-10l5-5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />} />
            <h1 id="hero-title" className="relative">
              <span className="wordmark display block">
                {'Somer'.split('').map((ch, i) => (
                  <span key={i} className="wordmark-letter" style={{ ['--i' as string]: i }}>
                    {ch}
                  </span>
                ))}
              </span>
              <Swash className="hero-swash mx-auto mt-1 h-4 w-[64%] sm:mt-2 sm:h-6" />
              <span className="script hero-line mt-1 block text-[2.4rem] leading-none text-pink-deep sm:text-[3.6rem]">make this summer count</span>
            </h1>
            <p className="hero-line hand mt-5 max-w-[40rem] text-balance text-[1.05rem] uppercase tracking-[0.18em] text-ink sm:text-[1.3rem]" style={{ animationDelay: '1250ms' }}>
              South Africa’s summer, all in one place
            </p>
            <div className="hero-line mt-7 flex flex-wrap justify-center gap-3" style={{ animationDelay: '1400ms' }}>
              <Link href="/register" className="group btn btn-lg btn-primary" data-magnetic="">
                <span>Start your summer</span>
                <ArrowRight size={18} className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link href="/whats-on" className="btn btn-lg btn-cream" data-magnetic="0.2">
                <span>See what’s on</span>
              </Link>
            </div>
          </div>
        </section>

        {/* ── Four posters: what Somer does ── */}
        <section aria-labelledby="pillars" className="relative bg-sea-deep text-cream">
          <WaveBand className="absolute inset-x-0 bottom-full h-8 w-full sm:h-12" fill="var(--color-sea-deep)" crest="var(--color-sea)" />
          <h2 id="pillars" className="sr-only">
            What you can do on Somer
          </h2>
          <ul className="mx-auto grid max-w-[1240px] grid-cols-2 gap-x-4 gap-y-10 px-5 py-14 sm:gap-x-6 sm:px-8 lg:grid-cols-4 lg:py-16">
            {PILLARS.map((p, i) => (
              <li key={p.title} data-reveal="" style={{ ['--i' as string]: i }} className="group relative flex flex-col items-start">
                <span className="pillar-art grid h-24 place-items-center transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-rotate-6 group-hover:scale-110">
                  <PillarArt art={p.art} />
                </span>
                <h3 className="display mt-3 text-[2rem] text-lemon">
                  <Link href={p.href} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-lemon">
                    {p.title}
                  </Link>
                </h3>
                <p className="mt-2 max-w-[17rem] leading-relaxed text-cream">{p.text}</p>
              </li>
            ))}
          </ul>
          <WaveBand className="absolute inset-x-0 top-full h-8 w-full sm:h-12" fill="var(--color-sea-deep)" crest="var(--color-pink)" flip />
        </section>

        {/* ── Real upcoming events, as tickets ── */}
        <section aria-labelledby="coming-up" className="mx-auto max-w-[1240px] px-5 pb-6 pt-24 sm:px-8 lg:pt-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">No account needed</p>
              <h2 id="coming-up" className="display display-print mt-2 text-[3rem] sm:text-[4.2rem]">
                <WordReveal trigger="scroll">Coming up</WordReveal>
              </h2>
            </div>
            <Link href="/whats-on" className="btn btn-ghost">
              <CalendarDays size={16} aria-hidden="true" />
              <span>All events</span>
            </Link>
          </div>
          <div className="mt-8">
            <Suspense fallback={<EventsSkeleton />}>
              <ComingUp />
            </Suspense>
          </div>
        </section>

        {/* ── Summer moods: torn photos pinned to a pink board ── */}
        <section aria-labelledby="moods" className="relative mt-20 bg-pink-deep text-cream">
          <WaveBand className="absolute inset-x-0 bottom-full h-8 w-full sm:h-12" fill="var(--color-pink-deep)" crest="var(--color-lemon)" />
          <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.8fr_2fr] lg:items-center lg:py-20">
            <div>
              <h2 id="moods" className="display display-poster text-[3rem] sm:text-[4rem]">
                <WordReveal trigger="scroll">Pick a summer mood</WordReveal>
              </h2>
              <p className="mt-4 max-w-sm leading-relaxed text-cream">Sundowners, a braai day, the beach or a night out. Each mood fills a day with real places near you.</p>
            </div>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3">
              {MOODS.slice(0, 6).map((m, i) => (
                <li key={m.slug} data-reveal="image" style={{ ['--i' as string]: i % 3 }} className={`group relative ${TILTS[i % TILTS.length]}`}>
                  <div className="mood-photo relative aspect-[4/5] overflow-hidden bg-cream p-2 pb-0">
                    <div className="relative h-[82%] overflow-hidden">
                      <Photo name={m.photo} sizes="(min-width: 1024px) 22vw, 45vw" className="transition-[scale] duration-1000 ease-[var(--ease-soft)] group-hover:scale-105" />
                    </div>
                    <p className="script grid h-[18%] place-items-center px-1 text-center text-[1.35rem] leading-[0.95] text-ink sm:text-[1.6rem]">
                      <Link href={`/moods/${m.slug}`} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-lemon">
                        {m.label}
                      </Link>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ── Join: an admission ticket ── */}
        <section className="mx-auto max-w-[1240px] px-5 pb-20 pt-20 sm:px-8">
          <div data-reveal="scale" className="ticket-wrap">
            <div className="ticket ticket-h flex flex-col items-stretch bg-lemon text-ink sm:flex-row">
              <div className="relative flex-1 overflow-hidden px-6 py-10 sm:px-12">
                <Hibiscus className="absolute -bottom-10 -right-8 w-44 opacity-90 sm:w-56" leaves={false} />
                <p className="hand text-[1.1rem] uppercase tracking-[0.16em]">Admit one · free</p>
                <h2 className="display display-print mt-2 max-w-xl text-[2.6rem] sm:text-[3.6rem]">
                  <WordReveal trigger="scroll">Real places. Real events. No filler.</WordReveal>
                </h2>
                <p className="relative mt-4 max-w-xl leading-relaxed">
                  Places come from OpenStreetMap, events from ticketing partners and our own team. If we can’t check it, we don’t list it, and past events disappear on their own.
                </p>
                <Link href="/register" className="btn btn-lg btn-primary relative mt-7" data-magnetic="">
                  <span>Create your free account</span>
                </Link>
              </div>
              <div className="ticket-stub grid place-items-center bg-pink-deep px-6 py-6 text-cream sm:w-[7rem] sm:py-0">
                <p className="hand text-[1.4rem] uppercase tracking-[0.2em] sm:[writing-mode:vertical-rl]">Summer pass</p>
              </div>
            </div>
          </div>
          <ConfessBanner className="mt-8" />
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
      <div className="scroller -mx-5 px-5 pb-4 pt-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
        {events.map((e, i) => (
          <div key={e.id} data-reveal="" style={{ ['--i' as string]: Math.min(i, 4) }} className="w-[78vw] max-w-[300px] sm:w-[280px]">
            <EventCard event={e} category={categoryLite(categories.get(e.category_slug))} className="h-full" />
          </div>
        ))}
      </div>
      <nav aria-label="Events by city" className="mt-6 flex flex-wrap items-center gap-2">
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
