import { Shrikhand } from 'next/font/google';
import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowRight, CalendarDays, Map } from 'lucide-react';
import { EventCard } from '@/components/events/EventCard';
import { EventsSkeleton } from '@/components/home/EventsSection';
import { Logo } from '@/components/ui/Logo';
import { ConfessBanner } from '@/components/confess/ConfessBanner';
import { Photo } from '@/components/ui/Photo';
import { WordReveal } from '@/components/motion/WordReveal';
import { PHOTOS, type PhotoKey } from '@/lib/photos';
import { SummerArt } from '@/components/ui/SummerArt';
import { EVENT_CITIES } from '@/lib/cities';
import { seasonState } from '@/lib/season';
import { eventCountsByCity, eventsForDashboard } from '@/server/events/service';
import { getCategoryMap } from '@/server/services/categories';
import { categoryLite } from '@/server/services/context';

// The landing headline's retro script; every other heading stays Schibsted Grotesk.
const shrikhand = Shrikhand({ weight: '400', subsets: ['latin'], display: 'swap' });

const FEATURES: { title: string; text: string; photo: PhotoKey; tag: string; href: string; sticker: string }[] = [
  { tag: 'Explore', href: '/explore', title: 'Find your spot', text: 'Beaches, braai spots, markets, viewpoints and coffee — on a map of real places across South Africa.', photo: 'blyde-canyon', sticker: 'bg-sea-deep text-white' },
  { tag: 'What’s On?', href: '/whats-on', title: 'Know what’s happening', text: 'Gigs, festivals, Christmas markets and summer parties in Joburg, Cape Town, Pretoria, Durban and the holiday towns from Stellenbosch to Ballito.', photo: 'durban-pier', sticker: 'bg-coral text-white' },
  { tag: 'Challenges', href: '/register', title: 'One small adventure a day', text: 'A fresh, mostly-free summer challenge every day — plus a bigger one each week. Collect points and badges.', photo: 'durban-beachfront', sticker: 'bg-sun text-black' },
  { tag: 'My Summer', href: '/register', title: 'Keep the good bits', text: 'A bucket list, a photo journal and a timeline of everything you did this summer.', photo: 'park-friends', sticker: 'bg-lemon text-black' },
];

const CHIP_TINTS = ['!bg-sea-soft', '!bg-sun-soft', '!bg-coral-soft', '!bg-peach'];

/** Hero mosaic, beside the Cape Town drawing: real South African summer places, each named on a sticker. */
const HERO: { photo: PhotoKey; sticker: string }[] = [
  { photo: 'muizenberg-huts', sticker: 'bg-coral text-white rotate-3' },
  { photo: 'boulders-penguins', sticker: 'bg-sea-deep text-white -rotate-2' },
];

export function Welcome() {
  const season = seasonState();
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
          <div className="relative grid h-[62vh] min-h-[420px] grid-cols-[1.25fr_1fr] grid-rows-2 gap-2 sm:h-[70vh] sm:gap-3">
            <figure className="hero-tile relative row-span-2 m-0 overflow-hidden rounded-[14px]" style={{ ['--i' as string]: 0 }}>
              <picture>
                <source media="(max-width: 639px)" srcSet="/art/cape-town-phone.svg" />
                {/* eslint-disable-next-line @next/next/no-img-element -- an SVG, nothing for the image optimiser to do */}
                <img src="/art/cape-town.svg" alt="Drawing of Table Mountain at a pink sunset, with a sailing boat and king proteas" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-bottom" />
              </picture>
              <figcaption className="sticker absolute bottom-2.5 left-2.5 bg-lemon text-black">
                Table Mountain<span className="hidden sm:inline">, Cape Town</span>
              </figcaption>
            </figure>
            {HERO.map((h, i) => (
              <figure key={h.photo} className="hero-tile photo-settle relative m-0 overflow-hidden rounded-[14px]" style={{ ['--i' as string]: i + 1 }}>
                {/* Each tile drifts at its own depth as the page scrolls. */}
                <div className="parallax-hero sunset absolute inset-x-0 -top-[10%] bottom-0" style={{ ['--depth' as string]: `${11 + i * 3}%` }}>
                  <Photo name={h.photo} sizes="(min-width: 640px) 45vw, 44vw" />
                </div>
                <figcaption className={`sticker absolute bottom-2.5 left-2.5 ${h.sticker}`}>
                  {PHOTOS[h.photo].place}
                </figcaption>
              </figure>
            ))}
            <span className="absolute -top-4 right-1 grid h-[74px] w-[74px] sun-scroll rotate-12 place-items-center rounded-full bg-sun text-black ring-4 ring-white sm:h-24 sm:w-24">
              <SummerArt name="sun" size={46} stroke={1.5} />
            </span>
          </div>
          <div className="px-2 pt-6 sm:px-2">
            <p className="page-enter inline-block bg-sun px-1.5 py-0.5 text-[0.9rem] font-bold text-black">
              {season.phase === 'before' ? `${season.daysUntil} days until summer` : `Day ${season.day} of summer`} · South Africa
            </p>
            <h1 className={`display wave-under retro ${shrikhand.className} mt-4 w-fit max-w-3xl text-[3.25rem] sm:text-7xl lg:text-[6.2rem]`}>
              <WordReveal delay={380}>Make this summer count.</WordReveal>
            </h1>
            <p className="page-enter mt-5 max-w-xl text-lg leading-relaxed text-ink-2" style={{ animationDelay: '520ms' }}>
              Discover places and events near you, take on a daily summer challenge and keep the memories — all in one place.
            </p>
            <div className="page-enter mt-8 flex flex-wrap gap-3" style={{ animationDelay: '640ms' }}>
              <Link href="/register" className="group btn btn-lg btn-primary" data-magnetic="">
                <span>Start your summer</span>
                <ArrowRight size={18} className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:translate-x-1" aria-hidden="true" />
              </Link>
              <Link href="/whats-on" className="btn btn-lg btn-ghost" data-magnetic="0.2">
                <span>See what’s on</span>
              </Link>
            </div>
          </div>
        </section>

        <div className="wave-rule mx-5 mt-16 sm:mx-8" aria-hidden="true" />

        <section aria-labelledby="coming-up" className="mx-auto max-w-[1240px] px-5 pt-10 sm:px-8 lg:pt-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="eyebrow">No account needed</p>
              <SummerArt name="umbrella" className="mt-3 text-coral" />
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
            <SummerArt name="lolly" className="mt-3 text-sun" />
            <h2 className="display mt-2 text-[2.6rem] lg:text-6xl">
              <WordReveal trigger="scroll">Everything a South African summer needs.</WordReveal>
            </h2>
          </div>
          <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2">
            {FEATURES.map((f, i) => (
              <div key={f.tag} data-reveal="image" style={{ ['--i' as string]: i % 2 }}>
              <article className="group relative h-full">
                <div className="relative aspect-[16/9] overflow-hidden rounded-md">
                  <div className="parallax sunset absolute inset-x-0 -inset-y-[8%]">
                  <Photo name={f.photo} sizes="(min-width: 640px) 50vw, 100vw" className="transition-[scale] duration-1000 ease-[var(--ease-soft)] group-hover:scale-105" />
                  </div>
                </div>
                <div className="pt-4">
                  <p className={`sticker ${f.sticker}`}>{f.tag}</p>
                  <h3 className="display mt-3 text-[1.9rem]">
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
          <div data-reveal="scale" className="relative grid gap-8 overflow-hidden rounded-[18px] bg-coral px-6 pb-36 pt-12 text-white sm:px-12 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            {/* eslint-disable-next-line @next/next/no-img-element -- decorative SVG */}
            <img src="/art/clouds.svg" alt="" loading="lazy" className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full object-cover object-top sm:h-32" />
            <div className="relative">
              <SummerArt name="sun" className="mb-3 text-lemon" />
              <h2 className="display text-[2.6rem] sm:text-5xl"><WordReveal trigger="scroll">Real places. Real events. No filler.</WordReveal></h2>
              <p className="mt-4 max-w-xl leading-relaxed text-white">
                Places come from OpenStreetMap, events from ticketing partners and our own team. If we can’t verify it, we don’t list it — and past events disappear on their own.
              </p>
            </div>
            <div className="relative lg:text-right">
              <Link href="/register" className="btn btn-lg bg-lemon text-black hover:bg-[#ffb67d]" data-magnetic="">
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
