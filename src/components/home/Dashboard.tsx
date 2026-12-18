import { CoastalPicks } from './CoastalPicks';
import Link from 'next/link';
import { ConfessBanner } from '@/components/confess/ConfessBanner';
import { Suspense } from 'react';
import { ArrowUpRight, CalendarDays, Compass, Route, Sun, Sunset, Trophy } from 'lucide-react';
import { CategoryIcon } from '@/components/ui/Icon';
import { inkOn } from '@/lib/colors';
import { MOODS } from '@/lib/moods';
import { Page, SectionHeader } from '@/components/shell/AppShell';
import { ChallengeCard } from '@/components/challenges/ChallengeCard';
import { Counter } from '@/components/ui/Counter';
import { sunTimes } from '@/lib/sun';
import { rowWhen } from '@/components/events/EventCard';
import { dateKey, daysLeftInWeek, formatLongDate, formatTime } from '@/lib/time';
import { listEvents } from '@/server/events/service';
import type { SessionUser } from '@/server/auth';
import { bucketProgress, listBucket } from '@/server/services/bucket';
import { getCategoryMap } from '@/server/services/categories';
import { getCurrentChallenge, streaks, totalPoints } from '@/server/services/challenges';
import { categoryLite, interestPlaceCategories, toChallengeView, userLocation } from '@/server/services/context';
import { describeWeather, getWeather, weatherNudge } from '@/server/services/weather';
import { EventsSection, EventsSkeleton } from './EventsSection';
import { NearbySection } from './NearbySection';
import { Recommendations } from './Recommendations';
import { BucketPreview } from './BucketPreview';


export async function Dashboard({ user, welcome }: { user: SessionUser; welcome: boolean }) {
  const loc = userLocation(user);
  const now = new Date();
  const where = { city: loc.city.events ? loc.city.slug : null, near: loc.city.events ? null : { lat: loc.lat, lng: loc.lng, km: 40 } };
  const [daily, weekly, categories, weather, points, streak, progress, bucket, weekend] = await Promise.all([
    getCurrentChallenge(user, 'daily', now),
    getCurrentChallenge(user, 'weekly', now),
    getCategoryMap(),
    getWeather(loc.lat, loc.lng),
    totalPoints(user.id),
    streaks(user.id, now),
    bucketProgress(user.id),
    listBucket(user.id),
    listEvents({ ...where, when: 'weekend', limit: 12 }, user.id, now),
  ]);
  // Lead with what's on this weekend; on a quiet weekend, the rest of the week. Editor's picks first.
  const upcoming = weekend.length ? weekend : await listEvents({ ...where, when: 'week', limit: 12 }, user.id, now);
  const heroEvents = [...upcoming].sort((a, b) => Number(b.featured) - Number(a.featured)).slice(0, 4);
  const heroLabel = weekend.length ? `On this weekend in ${loc.city.name}` : `Coming up this week in ${loc.city.name}`;
  const today = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', day: 'numeric', month: 'long' }).format(now);
  const weekday = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'long' }).format(now);
  const sun = sunTimes(dateKey(now), loc.lat, loc.lng);
  const sunsetPassed = now > sun.sunset;
  const firstName = user.displayName.split(' ')[0];
  const w = weather ? describeWeather(weather.code) : null;
  const nudge = weather ? weatherNudge(weather) : null;

  return (
    <Page>
      <CoastalPicks />
      <section className="home-today">
        <div className="forecast">
          <p className="brief-label">
            {welcome ? `Welcome to Somer, ${firstName} · ` : ''}{weekday} · {loc.precise ? 'Near you' : loc.city.name}
          </p>
          <h2 className=" mt-4 w-fit text-[3rem] sm:text-6xl lg:text-[4.4rem]">{today}</h2>
          <div className="stagger mt-5 space-y-2 text-[1.05rem] text-ink-2" style={{ ['--stagger' as string]: '90ms' }}>
            {weather && w ? (
              <p className="flex flex-wrap items-center gap-x-2" style={{ ['--i' as string]: 4 }}>
                <Sun size={18} className="spin-slow text-sun-deep" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-ink">{weather.temperature}°</strong> and {w.label} in{' '}
                  {loc.precise ? 'your area' : loc.city.name}
                  {weather.max > weather.temperature ? <span className="text-ink-3"> · high of {weather.max}°</span> : null}
                </span>
              </p>
            ) : null}
            <p className="flex items-center gap-2" style={{ ['--i' as string]: 5 }}>
              <Sunset size={18} className="text-sun-deep" aria-hidden="true" />
              {sunsetPassed ? (
                <span>Tomorrow’s sunrise is at {formatTime(sunTimes(dateKey(new Date(now.getTime() + 86_400_000)), loc.lat, loc.lng).sunrise)}.</span>
              ) : (
                <span>
                  Sunset tonight at <strong className="font-semibold text-ink">{formatTime(sun.sunset)}</strong>
                  <span className="text-ink-3"> · golden hour from {formatTime(sun.goldenHour)}</span>
                </span>
              )}
            </p>
            {nudge ? (
              <p className="text-ink-3" style={{ ['--i' as string]: 6 }}>
                {nudge}
              </p>
            ) : null}
          </div>
        </div>
        <div className="local-agenda" data-reveal="">
            <div className="flex items-center justify-between gap-3 px-2">
              <p className="brief-label">{heroLabel}</p>
              <Link href="/whats-on" className="inline-flex items-center gap-1 text-sm font-semibold text-ink underline-offset-4 hover:underline">
                See all <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
            {heroEvents.length ? (
              <ul className="mt-2">
                {heroEvents.map((e) => (
                  <li key={e.id}>
                    <Link href={`/events/${e.id}`} className="agenda-line">

                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{e.title}</span>
                        <span className="block text-sm text-ink-3">
                          <span className="text-ink">{rowWhen(e)}</span> · {e.venue_name ?? 'Venue to be confirmed'}
                        </span>
                      </span>
                      {e.featured ? <span className="brief-label">Pick</span> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-2 pt-2 text-sm text-ink-3">Nothing listed for {loc.city.name} this week yet. Our scouts add new events every day.</p>
            )}
          </div>
      </section>


      {/* ── Challenge & your summer ── */}
      <section className="home-activity stagger" style={{ ['--stagger' as string]: '110ms' }}>
        <div className="space-y-4" style={{ ['--i' as string]: 3 }}>
          {daily ? (
            <ChallengeCard c={toChallengeView(daily, categories)} />
          ) : (
            <div className="card p-8 text-ink-3">No challenges are active right now. Check back soon.</div>
          )}
          {weekly ? <ChallengeCard c={toChallengeView(weekly, categories)} variant="compact" daysLeft={daysLeftInWeek(now)} /> : null}
        </div>

        <aside className="season-summary" aria-label="Your summer so far">
          <header><h2>My summer</h2><Link href="/challenges">Badges ↗</Link></header>
          <dl>
            <div><dt>Points</dt><dd><Counter value={points}/></dd></div>
            <div><dt>Day streak</dt><dd><Counter value={streak.current}/></dd></div>
          </dl>
          <label>Bucket list <b>{progress.done} / {progress.total}</b>
            <progress max={progress.total || 1} value={progress.done}/>
          </label>
          <BucketPreview items={bucket.filter((b) => !b.completed_at).slice(0, 3).map((b) => ({ id: b.id, title: b.title }))} />
        </aside>
      </section>

      {/* ── Quick navigation ── */}
      <nav aria-label="Quick links" className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { href: '/explore', label: 'Explore', text: 'Beaches, braai spots & more', icon: Compass },
          { href: '/whats-on', label: 'What’s On?', text: `Events in ${loc.city.name}`, icon: CalendarDays },
          { href: '/challenges', label: 'Challenges', text: 'Badges & history', icon: Trophy },
          { href: '/my-summer', label: 'My Summer', text: 'Memories & bucket list', icon: Sun },
        ].map(({ href, label, text, icon: Icon }, i) => (
          <div key={href} data-reveal="" style={{ ['--i' as string]: i }}>
          <Link href={href} className="card card-hover group flex h-full items-center gap-3 p-4">
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white`}>
              <Icon size={19} className="icon-wiggle" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{label}</span>
              <span className="block truncate text-xs text-ink-3">{text}</span>
            </span>
            <ArrowUpRight size={16} className="hidden shrink-0 text-ink-3 transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 sm:block" aria-hidden="true" />
          </Link>
          </div>
        ))}
      </nav>
      <ConfessBanner className="mt-3" />


      {/* ── What's on ── */}
      <section className="mt-10" aria-labelledby="events-heading">
        <SectionHeader title={<span id="events-heading">What’s on near you</span>} href="/whats-on">
          The next three weeks in {loc.city.name}
        </SectionHeader>
        <Suspense fallback={<EventsSkeleton />}>
          <EventsSection user={user} />
        </Suspense>
      </section>


      {/* ── Plan a day ── */}
      <section className="mt-10" aria-labelledby="plan-heading">
        <SectionHeader title={<span id="plan-heading">Plan a day</span>} href="/plans" linkLabel="Your plans">
          Coffee here, a braai there, sundowners to finish. Build the day, see it on the map and send it to the group.
        </SectionHeader>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <Link key={m.slug} href={`/moods/${m.slug}`} className="mood-chip" style={{ '--mood': m.color, '--mood-ink': inkOn(m.color) } as React.CSSProperties}>
              <CategoryIcon name={m.icon} size={15} strokeWidth={2.2} />
              {m.label}
            </Link>
          ))}
          <Link href="/plans/new" className="btn btn-primary btn-sm">
            <Route size={15} aria-hidden="true" /> Start a blank plan
          </Link>
        </div>
      </section>


      {/* ── Around you ── */}
      <section className="mt-10" aria-labelledby="nearby-heading">
        <SectionHeader title={<span id="nearby-heading">Around you</span>} href="/explore">
          Editor’s picks and places Somer members love{loc.precise ? ' near you' : ` in ${loc.city.name}`}
        </SectionHeader>
        <NearbySection
          lat={loc.lat}
          lng={loc.lng}
          radiusKm={loc.precise ? 8 : 12}
          categories={interestPlaceCategories(user).filter((c) => categories.get(c)?.active && categories.get(c)?.osm_filters.length)}
          categoryInfo={Object.fromEntries([...categories.values()].filter((c) => c.kind === 'place').map((c) => [c.slug, categoryLite(c)!]))}
        />
      </section>


      {/* ── Recommended ── */}
      <section className="mt-10" aria-labelledby="recs-heading">
        <SectionHeader title={<span id="recs-heading">Ideas for your summer</span>} href="/my-summer/bucket-list" linkLabel="Bucket list">
          Picked for what you love — add the ones that speak to you.
        </SectionHeader>
        <Recommendations interests={user.interests} existing={bucket.map((b) => b.suggestion_slug).filter((s): s is string => !!s)} />
      </section>
    </Page>
  );
}
