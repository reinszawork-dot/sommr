import Link from 'next/link';
import { SunsetScene } from '@/components/ui/SunsetScene';
import { Suspense } from 'react';
import { ArrowRight, CalendarDays, Map } from 'lucide-react';
import { EventCard } from '@/components/events/EventCard';
import { EventsSkeleton } from '@/components/home/EventsSection';
import { Logo } from '@/components/ui/Logo';
import { ConfessBanner } from '@/components/confess/ConfessBanner';
import { Photo } from '@/components/ui/Photo';
import { WordReveal } from '@/components/motion/WordReveal';
import { type PhotoKey } from '@/lib/photos';
import { SummerArt } from '@/components/ui/SummerArt';
import { EVENT_CITIES } from '@/lib/cities';
import { seasonState } from '@/lib/season';
import { saParts } from '@/lib/time';
import { eventCountsByCity, eventsForDashboard } from '@/server/events/service';
import { getCategoryMap } from '@/server/services/categories';
import { categoryLite } from '@/server/services/context';

const FEATURES: { title: string; text: string; photo: PhotoKey; tag: string; href: string }[] = [
  { tag: 'Explore', href: '/explore', title: 'Find your spot', text: 'Beaches, braai spots, markets, viewpoints and coffee — on a map of real places across South Africa.', photo: 'blyde-canyon' },
  { tag: 'What’s On?', href: '/whats-on', title: 'Know what’s happening', text: 'Gigs, festivals, Christmas markets and summer parties in Joburg, Cape Town, Pretoria, Durban and the holiday towns from Stellenbosch to Ballito.', photo: 'durban-pier' },
  { tag: 'Challenges', href: '/register', title: 'One small adventure a day', text: 'A fresh, mostly-free summer challenge every day — plus a bigger one each week. Collect points and badges.', photo: 'durban-beachfront' },
  { tag: 'My Summer', href: '/register', title: 'Keep the good bits', text: 'A bucket list, a photo journal and a timeline of everything you did this summer.', photo: 'park-friends' },
];

const CHIP_TINTS = ['!bg-pink-soft', '!bg-sun-soft', '!bg-coral-soft', '!bg-sea-soft'];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Two crossed palms, like the location mark on a beach party flyer. */
function PalmPair() {
  const palm = 'M30 58 C31 44 33 32 35 22 M35 22 C27 15 17 16 10 22 M35 22 C43 15 53 16 60 22 M35 22 C30 12 22 8 14 9 M35 22 C40 12 48 8 56 9';
  return (
    <svg viewBox="0 0 120 60" className="mb-1 ml-auto block h-8 w-auto sm:h-11" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" aria-hidden="true">
      <path d={palm} transform="rotate(-14 30 58)" />
      <path d={palm} transform="translate(120 0) scale(-1 1) rotate(-14 30 58)" />
    </svg>
  );
}

export function Welcome() {
  const season = seasonState();
  const today = saParts();
  return (
    <div className="min-h-dvh">
      <div className="glass-on-scroll sticky top-0 z-40">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-5 py-4 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main">
          <Link href="/whats-on" className="btn btn-sm hidden text-ink-2 hover:bg-sand sm:inline-flex">
            What’s On
          </Link>
          <Link href="/explore" className="btn btn-sm hidden text-ink-2 hover:bg-sand sm:inline-flex">
            Explore
          </Link>
          <Link href="/login" className="btn btn-sm text-ink-2 hover:bg-sand">
            Sign in
          </Link>
          <Link href="/register" className="btn btn-primary btn-sm" data-magnetic="0.2">
            <span>Get started</span>
          </Link>
        </nav>
      </header>
      </div>

      <main>
        <section className="mx-auto max-w-[1240px] px-3 sm:px-6">
          {/* The festival poster: a real festival crowd under a pastel wash, the words on torn poster paper. */}
          <div className="sunset hero-tile relative flex min-h-[640px] flex-col items-center justify-center px-3 pb-14 pt-14 text-center sm:min-h-[min(86vh,760px)] sm:px-6">
            <SunsetScene scene="festival" />
            <div className="poster-sheet relative flex max-w-[860px] flex-col items-center px-5 pb-8 pt-7 sm:px-12 sm:pb-10 sm:pt-9">
            <p className="page-enter eyebrow text-base sm:text-lg">
              {season.phase === 'before' ? `${season.daysUntil} days until summer` : `Day ${season.day} of summer`} · South Africa
            </p>
            <h1 className="display display-poster mt-6 max-w-4xl text-[2.9rem] leading-[1.02] sm:text-7xl lg:text-[5.6rem]">
              <WordReveal delay={380} glyphs>
                Make this summer count
              </WordReveal>
            </h1>
            <p className="script page-enter mt-3 text-2xl text-ink sm:text-3xl" style={{ animationDelay: '480ms' }}>
              Mzansi, it’s summer!
            </p>
            <div className="page-enter mt-7 flex flex-wrap justify-center gap-3" style={{ animationDelay: '640ms' }}>
              <Link href="/register" className="group btn btn-lg btn-primary" data-magnetic="">
                <span>Start your summer</span>
                <ArrowRight size={18} className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link href="/whats-on" className="btn btn-lg btn-cream" data-magnetic="0.2">
                <span>See what’s on</span>
              </Link>
            </div>
            </div>
          </div>
          {/* Poster fine print: where, what and when, like the bottom of a festival flyer. */}
          <div className="page-enter mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-2 sm:gap-6" style={{ animationDelay: '760ms' }}>
            <p className="hand text-right text-xl leading-tight text-pink-deep sm:text-3xl">
              <PalmPair />
              All over
              <br />
              South Africa
            </p>
            <span className="h-16 w-1 rounded-full bg-sun sm:h-20" aria-hidden="true" />
            <p className="hand text-xl leading-none text-pink-deep sm:text-3xl">
              <span className="block text-4xl sm:text-6xl">{today.day}</span>
              {MONTHS[today.month - 1]} {today.year}
            </p>
          </div>
          <p className="mx-auto mt-6 max-w-xl px-3 text-center text-lg leading-relaxed text-ink-2">
            Discover places and events near you, take on a daily summer challenge and keep the memories, all in one place.
          </p>
        </section>

        <div className="wave-rule mx-5 mt-16 sm:mx-8" aria-hidden="true" />

        <section aria-labelledby="coming-up" className="mx-auto max-w-[1240px] px-5 pt-10 sm:px-8 lg:pt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="eyebrow">No account needed</p>
              <SummerArt name="umbrella" className="mt-3 text-pink-deep" />
              <h2 id="coming-up" className="display mt-2 text-[2.6rem] sm:text-5xl">
                <WordReveal trigger="scroll">Coming up around South Africa</WordReveal>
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

        <div className="wave-rule mx-5 mt-16 sm:mx-8" aria-hidden="true" />

        <section className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8 lg:py-16">
          <div className="max-w-2xl">
            <p className="eyebrow" data-reveal="fade">
              What’s inside
            </p>
            <SummerArt name="lolly" className="mt-3 text-sun-deep" />
            <h2 className="display mt-2 text-[2.6rem] lg:text-6xl">
              <WordReveal trigger="scroll">Everything a South African summer needs.</WordReveal>
            </h2>
          </div>
          <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2">
            {FEATURES.map((f, i) => (
              <div key={f.tag} data-reveal="image" style={{ ['--i' as string]: i % 2 }}>
              <article className="group relative h-full">
                <div className="torn relative aspect-[16/9] overflow-hidden">
                  <div className="parallax absolute inset-x-0 -inset-y-[8%]">
                  <Photo name={f.photo} sizes="(min-width: 640px) 50vw, 100vw" className="transition-[scale] duration-1000 ease-[var(--ease-soft)] group-hover:scale-105" />
                  </div>
                </div>
                <div className="pt-4">
                  <p className="hand paper-strip -rotate-2 text-lg">{f.tag}</p>
                  <h3 className="display mt-3 text-[1.8rem]">
                    <Link href={f.href} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-sea-deep">
                      {f.title}
                    </Link>
                  </h3>
                  <p className="mt-2 leading-relaxed text-ink-3">{f.text}</p>
                </div>
              </article>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-5 pb-24 sm:px-8">
          <div data-reveal="scale" className="relative grid gap-8 overflow-hidden rounded-[28px] sunset-sea px-6 pt-12 text-cream sm:px-12 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div className="relative">
              <SummerArt name="sun" className="mb-3 text-lemon" />
              <h2 className="display text-[2.6rem] sm:text-5xl"><WordReveal trigger="scroll">Real places. Real events. No filler.</WordReveal></h2>
              <p className="mt-4 max-w-xl leading-relaxed text-cream">
                Places come from OpenStreetMap, events from ticketing partners and our own team. If we can’t verify it, we don’t list it — and past events disappear on their own.
              </p>
            </div>
            <div className="relative lg:text-right">
              <Link href="/register" className="btn btn-lg bg-lemon text-ink hover:bg-[#ffdc66]" data-magnetic="">
                <span>Create your free account</span>
              </Link>
            </div>
          </div>
          <ConfessBanner className="mt-6" />
        </section>
      </main>

      <div className="wave-rule mx-5 sm:mx-8" aria-hidden="true" />
      <footer>
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-5 py-8 text-xs text-ink-3 sm:flex-row sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} Somer · A NextWave Digital app · <Link href="/organisers" className="underline">Organisers: list your event</Link> · <Link href="/confess" className="underline">Somer Confessions</Link> · <Link href="/privacy" className="underline">Privacy</Link> · <Link href="/terms" className="underline">Terms</Link></p>
          <p>
            Map data © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · Photography via{' '}
            <a className="underline" href="https://unsplash.com">Unsplash</a>
          </p>
        </div>
      </footer>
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
      <div className="scroller -mx-5 px-5 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
        {events.map((e, i) => (
          <div key={e.id} data-reveal="" style={{ ['--i' as string]: Math.min(i, 4) }} className="w-[78vw] max-w-[300px] sm:w-[280px]">
            <EventCard event={e} category={categoryLite(categories.get(e.category_slug))} className="h-full" />
          </div>
        ))}
      </div>
      <nav aria-label="Events by city" className="mt-6 flex flex-wrap items-center gap-2">
        {cities.map((c, i) => (
          <Link key={c.slug} href={`/whats-on?city=${c.slug}`} className={`chip ${CHIP_TINTS[i % CHIP_TINTS.length]}`}>
            {c.name} <span className="text-ink-3">· {counts[c.slug]}</span>
          </Link>
        ))}
        <Link href="/explore" className="chip">
          <Map size={14} aria-hidden="true" /> Places on the map
        </Link>
      </nav>
    </>
  );
}
