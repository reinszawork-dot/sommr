import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { Page } from '@/components/shell/AppShell';
import { EventDayList } from '@/components/events/EventDayList';
import { WhatsAppButton } from '@/components/common/WhatsAppButton';
import { EmptyState } from '@/components/ui/EmptyState';
import { EVENT_CITIES } from '@/lib/cities';
import { dateKey, timeAgo } from '@/lib/time';
import { dateWindow, lastImportAt, listEvents } from '@/server/events/service';
import { SITE_NAME, absoluteUrl, eventListJsonLd, jsonLdHtml, weekendDescription, weekendLabel } from '@/server/seo';
import { getCategories } from '@/server/services/categories';

/**
 * "What's on this weekend in <city>": one public page per What's On city, built
 * live from real listings, so it changes every week with the weekend itself.
 */
const cityFor = async (params: PageProps<'/this-weekend/[city]'>['params']) => {
  const { city } = await params;
  return EVENT_CITIES.find((c) => c.slug === city);
};

// Cached per request: the metadata and the page read the same list.
const weekendEvents = cache((slug: string) => listEvents({ city: slug, when: 'weekend', limit: 300 }, null));

export async function generateMetadata({ params }: PageProps<'/this-weekend/[city]'>): Promise<Metadata> {
  const city = await cityFor(params);
  if (!city) return { title: 'This weekend', robots: { index: false, follow: false } };
  const events = await weekendEvents(city.slug);
  const title = `What’s on this weekend in ${city.name} (${weekendLabel()})`;
  const description = weekendDescription(city.name, events);
  const url = `/this-weekend/${city.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_ZA', url, title, description },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function ThisWeekendPage({ params }: PageProps<'/this-weekend/[city]'>) {
  const city = await cityFor(params);
  if (!city) notFound();
  const [events, categories, updated] = await Promise.all([weekendEvents(city.slug), getCategories('event'), lastImportAt()]);
  const label = weekendLabel();
  const path = `/this-weekend/${city.slug}`;
  const free = events.filter((e) => e.is_free).length;
  const shareText = `What’s on in ${city.name} this weekend (${label}) 👇 ${events.length ? `${events.length} things to do` : 'Gigs, markets and more'}. Who’s keen?`;
  const share = <WhatsAppButton text={shareText} url={absoluteUrl(path)} label="Send to the group chat" />;

  return (
    <Page>
      {events.length ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(eventListJsonLd(`What’s on this weekend in ${city.name}`, events)) }} />
      ) : null}
      <header className="city-edition">
        <div><p className="section-label">This weekend · {label}</p>
          <h1>What’s on in <em>{city.name}</em></h1>
        </div>
        <div><p>
        {events.length
          ? `${events.length} ${events.length === 1 ? 'thing' : 'things'} to do from Friday evening to Sunday${free ? `, ${free} of them free` : ''}. Gigs, markets, festivals and summer parties, updated daily.`
          : 'Gigs, markets, festivals and summer parties, updated daily.'}
        </p>{share}</div>
      </header>

      <nav aria-label="Other cities" className="city-line -mt-2 mb-8 flex gap-2 overflow-x-auto pb-2">
        {EVENT_CITIES.map((c) => (
          <Link key={c.slug} href={`/this-weekend/${c.slug}`} aria-current={c.slug === city.slug ? 'page' : undefined} className={`btn btn-sm ${c.slug === city.slug ? 'btn-primary' : 'btn-ghost'}`}>
            {c.name}
          </Link>
        ))}
      </nav>

      {events.length ? (
        <EventDayList events={events} categories={categories} from={dateKey(dateWindow('weekend').from)} />
      ) : (
        <div className="card">
          <EmptyState
            icon={CalendarDays}
            title={`No events listed for ${city.name} this weekend yet`}
            action={
              <Link href={`/whats-on?city=${city.slug}&when=month`} className="btn btn-primary">
                See the month ahead
              </Link>
            }
          >
            We only list events from trusted ticketing sources, venue calendars and our team, never guesses. New events come in every day, so check back soon.
          </EmptyState>
        </div>
      )}

      {/* The invite nudge: the weekend is planned in group chats. */}
      <section className="card mt-10 flex flex-col gap-4 bg-sun-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8" aria-labelledby="invite">
        <div>
          <h2 id="invite" className="display text-[1.8rem]">Sorting the weekend with friends?</h2>
          <p className="mt-1 text-ink-2">Drop this list in the group chat and let everyone pick.</p>
        </div>
        {share}
      </section>

      <p className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <Link href={`/whats-on?city=${city.slug}`} className="link inline-flex items-center gap-1">
          Everything on in {city.name} this week <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </p>
      <p className="mt-4 text-xs leading-relaxed text-ink-3">
        Events come from Ticketmaster, Quicket, venue calendars and the Somer team. {updated ? `Last refreshed ${timeAgo(updated)}. ` : ''}Always confirm details with the organiser before you go.
      </p>
    </Page>
  );
}
