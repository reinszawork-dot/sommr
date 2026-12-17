import type { Metadata } from 'next';
import { PUBLIC_EVENT_STATUSES, SITE_NAME, absoluteUrl, eventDateLine, eventDescription, eventJsonLd, eventWhere, jsonLdHtml } from '@/server/seo';
import Link from 'next/link';
import { ViewTransition } from 'react';
import { WordReveal } from '@/components/motion/WordReveal';
import { notFound } from 'next/navigation';
import { AlertTriangle, ArrowLeft, CalendarPlus, Clock, ExternalLink, MapPin, Navigation, Ticket, User } from 'lucide-react';
import { Page } from '@/components/shell/AppShell';
import { MiniMap } from '@/components/common/MiniMap';
import { AddToPlan } from '@/components/plans/AddToPlan';
import { eventTime } from '@/server/services/plans';
import { SaveButton } from '@/components/common/SaveButton';
import { ShareButton } from '@/components/common/ShareButton';
import { WhatsAppButton } from '@/components/common/WhatsAppButton';
import { TrackedLink } from '@/components/analytics/TrackedLink';
import { Barcode, DatePanel, StubDate, startTime } from '@/components/events/EventCard';
import { PAINTED, paintedKind } from '@/components/events/PaintedTicket';
import { EventGallery } from '@/components/events/EventGallery';
import { isTicketSite } from '@/lib/tickets';
import { ExpandableText } from '@/components/common/ExpandableText';
import { directionsLinks } from '@/components/explore/mapStyle';
import { getCity } from '@/lib/cities';
import { dateRangeLabel, hasEnded, isMultiDay, lastDay, lastDayKey } from '@/lib/event-dates';
import { dateKey, formatLongDate, formatTime, timeAgo } from '@/lib/time';
import { saveEventAction } from '@/server/actions/activity';
import { optionalUser } from '@/server/auth';
import { getEvent, priceLabel } from '@/server/events/service';
import { getCategoryMap } from '@/server/services/categories';
import { categoryLite } from '@/server/services/context';

export async function generateMetadata({ params }: PageProps<'/events/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const e = await getEvent(id, null);
  // Drafts and pending submissions: no details in the head, and never indexed.
  if (!e || !PUBLIC_EVENT_STATUSES.includes(e.status)) return { title: 'Event', robots: { index: false, follow: false } };
  const description = eventDescription(e);
  const url = `/events/${e.id}`;
  return {
    title: e.title,
    description,
    alternates: { canonical: url },
    // Ended and cancelled events stay readable for people with the link but drop out of search.
    robots: e.status === 'published' ? undefined : { index: false, follow: true },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_ZA', url, title: e.title, description },
    twitter: { card: 'summary_large_image', title: e.title, description },
  };
}

const SOURCE_LABEL: Record<string, string> = {
  ticketmaster: 'Ticketmaster',
  quicket: 'Quicket',
  ical: 'a venue calendar',
  jsonld: 'the organiser’s website',
  admin: 'the Somer team',
  community: 'a Somer member, reviewed by our team',
};

export default async function EventPage({ params, searchParams }: PageProps<'/events/[id]'>) {
  const { id } = await params;
  const { from } = await searchParams;
  const backHref = typeof from === 'string' && from.startsWith('/whats-on?') ? from : '/whats-on';
  const user = await optionalUser();
  const e = await getEvent(id, user?.id ?? null);
  const visible = e && (['published', 'cancelled', 'archived'].includes(e.status) || user?.role === 'admin');
  if (!e || !visible) notFound();
  const categories = await getCategoryMap();
  const cat = categoryLite(categories.get(e.category_slug));
  const city = getCity(e.city_slug);
  const price = priceLabel(e);
  const ended = hasEnded(e);
  const multiDay = isMultiDay(e);
  // Only a ticketing site counts as "Get tickets": agents sometimes give a listing article as the ticket link.
  const ticketLink = isTicketSite(e.ticket_url);
  const photos = [e.image_url, ...e.gallery].filter((p): p is string => !!p);
  const linkLabel = !ticketLink ? 'Event info' : e.is_free ? 'Event details' : 'Get tickets';
  const photoHost = (() => { try { return new URL(e.image_url ?? '').hostname.replace(/^www\./, ''); } catch { return null; } })();
  const paint = PAINTED[paintedKind(e)];
  // Paper is the page colour, so a paper ticket gets a turquoise poster instead.
  const location = [e.venue_name, e.address && e.address !== e.venue_name ? e.address : null, !e.address ? city?.name : null].filter(Boolean).join(', ');

  return (
    <Page>
      {e.status === 'published' || e.status === 'cancelled' ? (
        // schema.org Event, so Google can show this in its event listings.
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(eventJsonLd(e)) }} />
      ) : null}
      {/* The poster: a painted scene for the kind of event, edge to edge under the menu, the name in tall capitals. */}
      <header className="eposter bleed-top -mt-6 mb-10 lg:-mt-10" style={{ ['--pt-art' as string]: `url(${paint.scene})` }}>
        <span className="eposter-art" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-10">
          <Link href={backHref} transitionTypes={['nav-back']} className="group hand inline-flex items-center gap-1.5 text-[1rem] uppercase tracking-[0.1em] hover:underline">
            <ArrowLeft size={16} className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-x-1" aria-hidden="true" /> What’s On
          </Link>
          <div className="eposter-text">
            {cat ? <p className="eposter-tag">{cat.label}</p> : null}
            <h1 className={`eposter-title ${e.title.length > 30 ? 'eposter-title-long' : ''}`}>
              <WordReveal delay={120}>{e.title}</WordReveal>
            </h1>
            {city ? <p className="script eposter-city">{city.name}</p> : null}
            <p className="hand page-enter mt-5 text-[1.1rem] uppercase leading-snug tracking-[0.08em] sm:text-[1.25rem]" style={{ animationDelay: '260ms' }}>
              {eventDateLine(e)}
              {e.venue_name ? <span className="block">{e.venue_name}</span> : null}
            </p>
            <div className="page-enter mt-4 flex flex-wrap gap-2" style={{ animationDelay: '320ms' }}>
              {price ? <span className="ticket-chip">{price}</span> : null}
              {e.sold_out ? <span className="ticket-chip">Sold out</span> : null}
              {e.featured ? <span className="ticket-chip">Editor’s pick</span> : null}
            </div>
            {!ended && e.status === 'published' ? (
              <div className="mt-4 inline-block rounded-xl bg-cream px-3 py-2 text-ink">
                <WhatsAppButton
                  text={`${e.title}
${eventDateLine(e)}${eventWhere(e) ? ` · ${eventWhere(e)}` : ''}
${multiDay ? 'Check session dates with the organiser.\n' : ''}Who’s keen?`}
                  url={absoluteUrl(`/events/${e.id}`)}
                  eventId={e.id}
                  className="btn w-full border-[1.5px] border-ink bg-[#25d366] font-bold text-ink hover:bg-[#1fc15c]"
                />
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {e.status === 'cancelled' ? (
        <div role="alert" className="mb-6 flex items-center gap-3 rounded-2xl bg-danger-soft px-5 py-4 text-danger">
          <AlertTriangle size={20} aria-hidden="true" /> This event has been cancelled by the organiser.
        </div>
      ) : ended || e.status === 'archived' ? (
        <div role="status" className="mb-6 flex items-center gap-3 rounded-2xl bg-sand px-5 py-4 text-ink-2">
          <Clock size={20} aria-hidden="true" /> This event has ended{e.status === 'archived' && !ended ? ' or is no longer listed by its source' : ''}.
        </div>
      ) : e.status !== 'published' ? (
        <div className="mb-6 rounded-2xl bg-sun-soft px-5 py-4 text-sm text-brick">Admin preview — status: {e.status}</div>
      ) : null}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <ViewTransition name={`event-media-${e.id}`} share="morph" default="none">
          <div className="relative overflow-hidden rounded-[14px] border-2 border-ink shadow-[4px_5px_0_var(--color-ink)] empty:hidden">
            {photos.length ? (
              <EventGallery photos={photos} title={e.title} />
            ) : (
              <div className="aspect-[16/9]">
                <DatePanel event={e} category={cat} />
              </div>
            )}
          </div>
          </ViewTransition>
          {photos.length && photoHost ? (
            <p className="mt-2 text-xs text-ink-3">Photos: {photoHost}</p>
          ) : (
            <p className="mt-2 text-xs text-ink-3">No photos of this event yet. Our scouts add the organiser’s photos as they find them.</p>
          )}
          {e.featured_note ? (
            <p className="mt-6 -rotate-1 rounded-[10px] bg-lemon px-5 py-4 text-ink shadow-[3px_4px_0_var(--color-ink)]">
              <span className="hand block text-[0.95rem] uppercase tracking-[0.1em]">Why we picked it</span>
              {e.featured_note}
            </p>
          ) : null}
          <h2 className="hand mt-10 text-[2.4rem] uppercase leading-none sm:text-[2.8rem]">About the event</h2>
          {e.description ? (
            <ExpandableText text={e.description} className="prose-sommr mt-4 max-w-2xl" />
          ) : (
            <p className="mt-4 text-ink-3">The organiser hasn’t shared a description. Check the ticket page for details.</p>
          )}
          {/* The facts at a glance, printed like a ticket's fine print. */}
          <dl className="mt-8 grid grid-cols-1 overflow-hidden rounded-[12px] border-2 border-ink shadow-[3px_4px_0_var(--color-ink)] sm:grid-cols-3">
            {[
              { k: 'Runs', v: multiDay ? dateRangeLabel(e) : formatLongDate(e.starts_at) },
              { k: 'Starts', v: e.all_day ? 'All day' : e.time_tbc ? 'To be confirmed' : startTime(e) },
              { k: 'Where', v: [e.venue_name, city?.name].filter(Boolean).join(', ') || 'Venue to be confirmed' },
            ].map((f, i) => (
              <div key={f.k} className={`bg-paper px-4 py-3 ${i ? 'border-t-2 border-ink sm:border-l-2 sm:border-t-0' : ''}`}>
                <dt className="hand text-[0.8rem] uppercase tracking-[0.14em] text-pink-deep">{f.k}</dt>
                <dd className="hand mt-0.5 text-[1.25rem] uppercase leading-tight">{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <aside className="stagger relative z-10 space-y-4 lg:-mt-64" style={{ ['--stagger' as string]: '120ms' }}>
          <div className="ticket-wrap" style={{ ['--i' as string]: 2 }}>
          <div className="ticket ticket-v flex flex-col bg-paper">
          <div className="space-y-4 p-6 pb-7">
            <div>
              <p className="hand text-[2.6rem] uppercase leading-[0.9]">{ended ? 'This one’s done' : 'Admit one'}</p>
              {!ended ? <p className="script -mt-0.5 ml-2 -rotate-2 text-[1.9rem] leading-none text-pink-deep">see you there</p> : null}
            </div>
            <div className="flex items-start gap-3">
              <Clock size={19} className="mt-0.5 text-brick" aria-hidden="true" />
              <div>
                <p className="font-semibold">{multiDay ? `${formatLongDate(e.starts_at)} – ${formatLongDate(lastDay(e))}` : formatLongDate(e.starts_at)}</p>
                <p className="text-sm text-ink-3">
                  {e.all_day
                    ? 'All day'
                    : e.time_tbc
                      ? 'Time to be confirmed by the organiser'
                      : multiDay
                        ? `Starts ${formatTime(e.starts_at)} on the first day${formatTime(e.ends_at!) === '00:00' ? '' : ` · ends ${formatTime(e.ends_at!)} on the last day`}`
                        : `${formatTime(e.starts_at)}${e.ends_at && e.ends_at > e.starts_at ? ` – ${formatTime(e.ends_at)}` : ''}`}
                </p>
              </div>
            </div>
            {location ? (
              <div className="flex items-start gap-3">
                <MapPin size={19} className="mt-0.5 text-brick" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{e.venue_name ?? 'Venue'}</p>
                  <p className="text-sm text-ink-3">{[e.address, city?.name].filter(Boolean).join(' · ')}</p>
                </div>
              </div>
            ) : null}
            {e.organiser ? (
              <div className="flex items-start gap-3">
                <User size={19} className="mt-0.5 text-brick" aria-hidden="true" />
                <p className="text-sm">
                  Hosted by <span className="font-semibold">{e.organiser}</span>
                </p>
              </div>
            ) : null}
            {!ended ? (
              <div className="flex items-start gap-3">
                <Ticket size={19} className="mt-0.5 text-brick" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{e.sold_out ? 'Sold out' : e.is_free ? 'Free entry' : price ?? 'Price not listed'}</p>
                  <p className="text-sm text-ink-3">
                    {e.sold_out
                      ? 'The organiser reports no tickets left'
                      : ticketLink ? (e.is_free ? 'Booking link below' : 'Tickets sold online') : e.is_free || price ? 'No online tickets listed' : 'Check the event info for prices'}
                  </p>
                </div>
              </div>
            ) : null}
            {e.ticket_url && !ended && e.status === 'published' ? (
              <div className="flex gap-2 pt-2">
                <TrackedLink event="ticket_click" eventId={e.id} href={e.ticket_url} target="_blank" rel="noopener noreferrer nofollow" className={`btn flex-1 ${ticketLink ? 'btn-primary' : 'btn-ghost'}`}>
                  {ticketLink ? <Ticket size={17} aria-hidden="true" /> : <ExternalLink size={17} aria-hidden="true" />} {linkLabel}
                </TrackedLink>
                <SaveButton saved={e.saved} onToggle={saveEventAction.bind(null, e.id)} label={e.title} />
              </div>
            ) : null}
          </div>
          <div className="ticket-stub flex h-[4.75rem] items-center justify-between gap-4 bg-lemon px-6 text-ink">
            {price && !ended ? (
              <span className="leading-none">
                <span className="hand block text-[0.85rem] uppercase tracking-[0.14em]">Tickets</span>
                <span className="hand block text-[2rem] uppercase">{price}</span>
              </span>
            ) : (
              <StubDate event={e} />
            )}
            <Barcode className="h-8 !w-24" />
          </div>
          </div>
          </div>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {!(e.ticket_url && !ended && e.status === 'published') ? (
                <SaveButton saved={e.saved} onToggle={saveEventAction.bind(null, e.id)} label={e.title} size="sm" />
              ) : null}
              {!ended ? (
                <TrackedLink event="calendar_add" eventId={e.id} href={`/api/events/${e.id}/ics`} className="btn btn-ghost btn-sm">
                  <CalendarPlus size={16} aria-hidden="true" /> Add to calendar
                </TrackedLink>
              ) : null}
              {!ended && e.status === 'published' ? (
                <AddToPlan
                  item={{
                    type: 'event',
                    id: e.id,
                    name: e.title,
                    category: e.category_slug,
                    lat: e.lat,
                    lng: e.lng,
                    time: eventTime(e, dateKey(e.starts_at)),
                    firstDay: dateKey(e.starts_at),
                    lastDay: lastDayKey(e),
                  }}
                  area={city?.name ?? null}
                  className="btn btn-soft btn-sm"
                />
              ) : null}
              <ShareButton title={e.title} eventId={e.id} className="btn btn-ghost btn-sm" />
              {e.lat != null && e.lng != null ? (
                <TrackedLink event="directions_click" eventId={e.id} href={directionsLinks(e.lat, e.lng).google} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                  <Navigation size={16} aria-hidden="true" /> Directions
                </TrackedLink>
              ) : null}
            </div>
          </div>
          {e.lat != null && e.lng != null ? (
            <div style={{ ['--i' as string]: 3 }}>
              <MiniMap lat={e.lat} lng={e.lng} color={cat?.color} label={e.venue_name ?? e.title} />
            </div>
          ) : null}
          <p className="px-1 text-xs leading-relaxed text-ink-3">
            Listed by {e.source_name && ['ticketmaster', 'quicket', 'ical', 'jsonld'].includes(e.source) ? e.source_name : SOURCE_LABEL[e.source] ?? 'Somer'}
            {e.last_seen_at ? ` · checked ${timeAgo(e.last_seen_at)}` : ` · updated ${timeAgo(e.updated_at)}`}. Details can change — confirm with the organiser.
            {e.source_url && e.source_url !== e.ticket_url ? (
              <>
                {' '}
                <a href={e.source_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-0.5 underline">
                  Original listing <ExternalLink size={11} aria-hidden="true" />
                </a>
              </>
            ) : null}
          </p>
        </aside>
      </div>
    </Page>
  );
}
