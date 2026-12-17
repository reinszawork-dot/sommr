import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, Plus, SearchX } from 'lucide-react';
import { Page, PageHeader } from '@/components/shell/AppShell';
import { EventFilters } from '@/components/events/EventFilters';
import { EventDayList } from '@/components/events/EventDayList';
import { eventWhen } from '@/components/events/EventCard';
import { EventsMap } from '@/components/events/EventsMap';
import { EmptyState } from '@/components/ui/EmptyState';
import { EVENT_CITIES, getCity } from '@/lib/cities';
import { dateKey, timeAgo } from '@/lib/time';
import { optionalUser } from '@/server/auth';
import { dateWindow, eventCountsByCity, lastImportAt, listEvents, type DateFilter, type PriceFilter } from '@/server/events/service';
import { getCategories } from '@/server/services/categories';
import { categoryLite, userLocation } from '@/server/services/context';
import { SITE_CARD, SITE_NAME } from '@/server/seo';

const WHATS_ON_TITLE = 'What’s on in South Africa this summer';
const WHATS_ON_DESCRIPTION =
  'Gigs, festivals, Christmas markets and summer parties in Joburg, Cape Town, Pretoria, Durban and the holiday towns, with dates, venues and prices. Updated daily.';

// Filters live in the query string; every filtered view points search engines at the one What’s On page.
export const metadata: Metadata = {
  title: 'What’s On?',
  description: WHATS_ON_DESCRIPTION,
  alternates: { canonical: '/whats-on' },
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_ZA', url: '/whats-on', title: WHATS_ON_TITLE, description: WHATS_ON_DESCRIPTION, images: [SITE_CARD] },
  twitter: { card: 'summary_large_image', title: WHATS_ON_TITLE, description: WHATS_ON_DESCRIPTION, images: [SITE_CARD] },
};

const PRICES: PriceFilter[] = ['any', 'free', 'under-200', '200-500', 'over-500'];
const WHENS = ['today', 'weekend', 'week', 'month', 'all'];

export default async function WhatsOnPage({ searchParams }: PageProps<'/whats-on'>) {
  const user = await optionalUser();
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');
  const loc = userLocation(user);
  const defaultCity = EVENT_CITIES.find((c) => c.slug === user?.citySlug)?.slug ?? 'all';
  const city = str('city') === 'all' || EVENT_CITIES.some((c) => c.slug === str('city')) ? str('city') : defaultCity;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(str('day')) ? str('day') : '';
  const when = (day ? `on:${day}` : WHENS.includes(str('when')) ? str('when') : 'week') as DateFilter;
  const price = (PRICES.includes(str('price') as PriceFilter) ? str('price') : 'any') as PriceFilter;
  const near = ['5', '10', '25', '50'].includes(str('near')) ? str('near') : '';
  const view = str('view') === 'map' ? 'map' : 'list';

  const [categories, counts, updated] = await Promise.all([getCategories('event'), eventCountsByCity(), lastImportAt()]);
  const cats = str('cat')
    .split(',')
    .filter((c) => categories.some((x) => x.slug === c));
  const cityObj = getCity(city);
  const nearCenter = near ? (cityObj && !loc.precise ? { lat: cityObj.lat, lng: cityObj.lng } : { lat: loc.lat, lng: loc.lng }) : null;

  const events = await listEvents(
    {
      city: city === 'all' ? null : city,
      when,
      categories: cats,
      price,
      near: nearCenter ? { ...nearCenter, km: Number(near) } : null,
      withCoords: view === 'map',
      limit: 300,
    },
    user?.id ?? null,
  );
  const catMap = new Map(categories.map((c) => [c.slug, c]));
  const totalInCity = city === 'all' ? Object.values(counts).reduce((a, b) => a + b, 0) : (counts[city] ?? 0);

  const cityName = city === 'all' ? 'South Africa' : (cityObj?.name ?? 'South Africa');

  const listQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    if (typeof value === 'string') listQuery.set(key, value);
  }
  const resetQuery = new URLSearchParams(listQuery);
  for (const key of ['cat', 'price', 'near']) resetQuery.delete(key);
  const returnTo = `/whats-on?${listQuery}`;

  return (
    <Page>
      <PageHeader
        eyebrow={`in ${cityName}`}
        paint={{ name: 'whatson', color: '#04302f', scene: '/art/painted/somer-ticket-dispenser.webp' }}
        title="What’s on"
      >
        Gigs, markets, festivals and summer parties — from ticketing partners and our team, updated daily.
      </PageHeader>

      <EventFilters
        cities={[{ slug: 'all', name: 'All of SA', count: 0 }, ...EVENT_CITIES.map((c) => ({ slug: c.slug, name: c.name, count: counts[c.slug] ?? 0 }))]}
        categories={categories.map((c) => categoryLite(c)!)}
        current={{ city, when: day ? '' : when, cats, price, near, view, day }}
      />

      <div className="event-results mt-8">
        {view === 'map' ? (
          <EventsMap
            returnTo={returnTo}
            center={cityObj ? { lat: cityObj.lat, lng: cityObj.lng } : { lat: loc.lat, lng: loc.lng }}
            events={events.map((e) => ({
              id: e.id,
              title: e.title,
              lat: e.lat!,
              lng: e.lng!,
              color: catMap.get(e.category_slug)?.color ?? '#a8286e',
              when: eventWhen(e),
              venue: e.venue_name,
            }))}
          />
        ) : events.length === 0 ? (
          <div className="card">
            {totalInCity === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title={`No events listed for ${cityName} yet`}
                action={
                  <Link href="/submit/event" className="btn btn-primary">
                    Suggest an event
                  </Link>
                }
              >
                We only list events from trusted ticketing sources, venue calendars and our team — never guesses. New events are imported every day, so check back soon.
              </EmptyState>
            ) : (
              <EmptyState
                icon={SearchX}
                title="Nothing matches those filters"
                action={
                  <Link href={price !== 'any' || near || cats.length ? `/whats-on?${resetQuery}` : `/whats-on?city=${city}&when=all`} className="btn btn-ghost">
                    {price !== 'any' || near || cats.length ? 'Clear price, distance and type' : 'Show all dates'}
                  </Link>
                }
              >
                Try a wider date range, another category or a bigger distance.
              </EmptyState>
            )}
          </div>
        ) : (
          <EventDayList events={events} categories={categories} showDistance={!!near} from={dateKey(dateWindow(when).from)} returnTo={returnTo} />
        )}
      </div>

      <p className="mt-10 text-xs leading-relaxed text-ink-3">
        Events come from Ticketmaster, Quicket, venue calendars and the Somer team.{' '}
        {updated ? `Last refreshed ${timeAgo(updated)}. ` : ''}Past events are removed automatically. Always confirm details with the organiser before you go.
      </p>
      {/* Kept off the banner so it reads like the poster; organisers still find it under the list. */}
      <div className="mt-12 flex flex-col items-start gap-3 rounded-2xl border-2 border-ink bg-lemon p-5 shadow-[0_4px_0_var(--color-ink)] sm:flex-row sm:items-center sm:justify-between">
        <p className="hand text-[1.3rem] uppercase leading-tight tracking-[0.04em]">Running an event, or know one we’re missing?</p>
        <span className="flex flex-wrap gap-2">
          <Link href="/organisers" className="btn btn-ghost">Organisers: list your event</Link>
          <Link href="/submit/event" className="btn btn-ghost">
            <Plus size={17} aria-hidden="true" /> Suggest an event
          </Link>
        </span>
      </div>
      <nav aria-label="This weekend by city" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="font-bold">This weekend in</span>
        {EVENT_CITIES.map((c) => (
          <Link key={c.slug} href={`/this-weekend/${c.slug}`} className="link">
            {c.name}
          </Link>
        ))}
      </nav>
    </Page>
  );
}
