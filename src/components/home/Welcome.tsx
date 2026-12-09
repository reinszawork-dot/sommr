import Link from 'next/link';
import { Suspense } from 'react';
import { ArrowRight, CalendarDays, Map } from 'lucide-react';
import { EventCard } from '@/components/events/EventCard';
import { EventsSkeleton } from '@/components/home/EventsSection';
import { Logo } from '@/components/ui/Logo';
import { Photo } from '@/components/ui/Photo';
import { WordReveal } from '@/components/motion/WordReveal';
import type { PhotoKey } from '@/lib/photos';
import { EVENT_CITIES } from '@/lib/cities';
import { seasonState } from '@/lib/season';
import { eventCountsByCity, eventsForDashboard } from '@/server/events/service';
import { getCategoryMap } from '@/server/services/categories';
import { categoryLite } from '@/server/services/context';

const FEATURES: { title: string; text: string; photo: PhotoKey; tag: string; href: string }[] = [
  { tag: 'Explore', href: '/explore', title: 'Find your spot', text: 'Beaches, braai spots, markets, viewpoints and coffee — on a map of real places across South Africa.', photo: 'blyde-canyon' },
  { tag: 'What’s On?', href: '/whats-on', title: 'Know what’s happening', text: 'Gigs, festivals, Christmas markets and summer parties in Joburg, Cape Town, Pretoria and Durban.', photo: 'festival' },
  { tag: 'Challenges', href: '/register', title: 'One small adventure a day', text: 'A fresh, mostly-free summer challenge every day — plus a bigger one each week. Collect points and badges.', photo: 'beach-sunset' },
  { tag: 'My Summer', href: '/register', title: 'Keep the good bits', text: 'A bucket list, a photo journal and a timeline of everything you did this summer.', photo: 'park-friends' },
];

export function Welcome() {
  const season = seasonState();
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-5 py-5 sm:px-8">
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

      <main>
        <section className="mx-auto max-w-[1240px] px-3 sm:px-6">
          <div className="photo-settle relative h-[78vh] min-h-[520px] overflow-hidden rounded-[30px] text-cream">
            <Photo name="camps-bay" priority sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-12">
              <p className="eyebrow !text-cream/80 page-enter">
                {season.phase === 'before' ? `${season.daysUntil} days until summer` : `Day ${season.day} of summer`} · South Africa
              </p>
              <h1 className="display mt-4 max-w-3xl text-[3.4rem] sm:text-7xl lg:text-[6.2rem]">
                <WordReveal delay={220}>
                  Make this summer <em className="text-[#f7c79e]">count</em>.
                </WordReveal>
              </h1>
              <p className="page-enter mt-5 max-w-xl text-lg text-cream/90" style={{ animationDelay: '520ms' }}>
                Discover places and events near you, take on a daily summer challenge and keep the memories — all in one calm, beautiful place.
              </p>
              <div className="page-enter mt-8 flex flex-wrap gap-3" style={{ animationDelay: '640ms' }}>
                <Link href="/register" className="group btn btn-lg bg-cream text-ink hover:bg-white" data-magnetic="">
                  <span>Start your summer</span>
                  <ArrowRight size={18} className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:translate-x-1" aria-hidden="true" />
                </Link>
                <Link href="/whats-on" className="btn btn-lg border border-white/40 text-cream hover:bg-white/10" data-magnetic="0.2">
                  <span>See what’s on</span>
                </Link>
              </div>
            </div>
            <p className="float-body absolute right-5 top-5 rounded-full bg-black/25 px-3 py-1 text-xs text-cream/85 backdrop-blur" style={{ ['--float-dur' as string]: '7s' }}>
              Camps Bay, Cape Town
            </p>
          </div>
        </section>

        <section aria-labelledby="coming-up" className="mx-auto max-w-[1240px] px-5 pt-16 sm:px-8 lg:pt-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="eyebrow">No account needed</p>
              <h2 id="coming-up" className="display mt-3 text-4xl sm:text-5xl">
                Coming up around South Africa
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

        <section className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="eyebrow" data-reveal="fade">
              What’s inside
            </p>
            <h2 className="display mt-3 text-5xl lg:text-6xl">
              <WordReveal trigger="scroll">Everything a South African summer needs.</WordReveal>
            </h2>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {FEATURES.map((f, i) => (
              <div key={f.tag} data-reveal="image" style={{ ['--i' as string]: i % 2 }}>
              <article data-tilt="3" data-tilt-glare="" className="card group relative h-full overflow-hidden">
                <div className="relative aspect-[16/9] overflow-hidden">
                  <Photo name={f.photo} sizes="(min-width: 640px) 50vw, 100vw" className="transition-[scale] duration-1000 ease-[var(--ease-soft)] group-hover:scale-105" />
                </div>
                <div className="p-6">
                  <p className="eyebrow !text-sun-deep">{f.tag}</p>
                  <h3 className="display mt-2 text-3xl">
                    <Link href={f.href} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-[inherit] focus-visible:after:ring-2 focus-visible:after:ring-sun-deep">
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
          <div data-reveal="scale" className="grid gap-8 rounded-[30px] bg-ink px-6 py-12 text-cream sm:px-12 lg:grid-cols-[1.4fr_1fr] lg:items-center">
            <div>
              <h2 className="display text-4xl sm:text-5xl">Real places. Real events. No filler.</h2>
              <p className="mt-4 max-w-xl leading-relaxed text-cream/75">
                Places come from OpenStreetMap, events from ticketing partners and our own team. If we can’t verify it, we don’t list it — and past events disappear on their own.
              </p>
            </div>
            <div className="lg:text-right">
              <Link href="/register" className="btn btn-lg bg-sun-deep text-white hover:bg-[#8f431f]" data-magnetic="">
                <span>Create your free account</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-5 py-8 text-xs text-ink-3 sm:flex-row sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} Somer · A NextWave Digital app · <Link href="/organisers" className="underline">Organisers: list your event</Link> · <Link href="/privacy" className="underline">Privacy</Link> · <Link href="/terms" className="underline">Terms</Link></p>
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
        {events.map((e) => (
          <div key={e.id} className="w-[78vw] max-w-[300px] sm:w-[280px]">
            <EventCard event={e} category={categoryLite(categories.get(e.category_slug))} className="h-full" />
          </div>
        ))}
      </div>
      <nav aria-label="Events by city" className="mt-6 flex flex-wrap items-center gap-2">
        {cities.map((c) => (
          <Link key={c.slug} href={`/whats-on?city=${c.slug}`} className="chip">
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
