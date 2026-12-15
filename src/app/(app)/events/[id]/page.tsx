import type { Metadata } from 'next';
import { PUBLIC_EVENT_STATUSES, SITE_NAME, absoluteUrl, eventDateLine, eventDescription, eventJsonLd, eventWhere, jsonLdHtml } from '@/server/seo';
import Link from 'next/link';
import { ViewTransition } from 'react';
import { WordReveal } from '@/components/motion/WordReveal';
import { notFound } from 'next/navigation';
import { AlertTriangle, ArrowLeft, CalendarPlus, Clock, ExternalLink, MapPin, Navigation, Ticket, User } from 'lucide-react';
import { Page } from '@/components/shell/AppShell';
import { MiniMap } from '@/components/common/MiniMap';
import { SaveButton } from '@/components/common/SaveButton';
import { ShareButton } from '@/components/common/ShareButton';
import { WhatsAppButton } from '@/components/common/WhatsAppButton';
import { TrackedLink } from '@/components/analytics/TrackedLink';
import { Barcode, DatePanel, StubDate, TicketArt, artFor, toneFor } from '@/components/events/EventCard';
import { WaveBand } from '@/components/brand/Art';
import { EventGallery } from '@/components/events/EventGallery';
import { isTicketSite } from '@/lib/tickets';
import { ExpandableText } from '@/components/common/ExpandableText';
import { directionsLinks } from '@/components/explore/mapStyle';
import { getCity } from '@/lib/cities';
import { hasEnded, isMultiDay, lastDay } from '@/lib/event-dates';
import { formatLongDate, formatTime, timeAgo } from '@/lib/time';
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

export default async function EventPage({ params }: PageProps<'/events/[id]'>) {
  const { id } = await params;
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
  const tone = toneFor(e.id);
  const art = artFor(e);
  // Paper is the page colour, so a paper ticket gets a turquoise poster instead.
  const posterBg = tone.body.startsWith('bg-paper') ? 'bg-sea' : tone.body.split(' ')[0];
  const dark = tone.body.includes('text-cream');
  const location = [e.venue_name, e.address && e.address !== e.venue_name ? e.address : null, !e.address ? city?.name : null].filter(Boolean).join(', ');

  return (
    <Page>
      {e.status === 'published' || e.status === 'cancelled' ? (
        // schema.org Event, so Google can show this in its event listings.
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(eventJsonLd(e)) }} />
      ) : null}
      {/* The poster: the event's colourway, its drawing, the name in brush capitals. */}
      <header className={`sunset banner ${posterBg} ${dark ? 'scene-dark' : 'scene-light'} -mt-6 mb-10 pb-16 pt-6 sm:pb-20 lg:-mt-10`}>
        <span className="scene-dots absolute inset-0" aria-hidden="true" />
        <div className="pointer-events-none absolute right-[-6%] top-4 flex h-[9.5rem] w-[55%] items-end justify-end sm:bottom-10 sm:top-auto sm:h-[78%] sm:w-[38%] lg:right-[4%]" aria-hidden="true">
          <TicketArt kind={art} className={art === 'camper' ? 'w-full' : 'h-full'} />
        </div>
        <div className="relative mx-auto w-full max-w-[1160px] px-4 sm:px-6 lg:px-10">
          <Link href="/whats-on" transitionTypes={['nav-back']} className="banner-text group hand inline-flex items-center gap-1.5 text-[1rem] uppercase tracking-[0.1em] hover:underline">
            <ArrowLeft size={16} className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-x-1" aria-hidden="true" /> What’s On
          </Link>
          <div className="mt-[7.5rem] max-w-[700px] sm:mt-10 lg:mt-14">
            {cat ? <p className="banner-tag">{cat.label}</p> : null}
            <h1 className={`display display-poster mt-4 leading-[0.95] ${e.title.length > 42 ? 'text-[2.1rem] sm:text-[2.9rem] lg:text-[3.4rem]' : 'text-[2.6rem] sm:text-[3.6rem] lg:text-[4.4rem]'}`}>
              <WordReveal delay={120}>{e.title}</WordReveal>
            </h1>
            <p className="banner-text hand page-enter mt-4 text-[1.15rem] uppercase leading-snug tracking-[0.06em] sm:text-[1.3rem]" style={{ animationDelay: '260ms' }}>
              {eventDateLine(e)}
              {e.venue_name || city ? <span className="block">{[e.venue_name, city?.name].filter(Boolean).join(', ')}</span> : null}
            </p>
            <div className="banner-text page-enter mt-4 flex flex-wrap gap-2" style={{ animationDelay: '320ms' }}>
              {price ? <span className="ticket-chip">{price}</span> : null}
              {e.sold_out ? <span className="ticket-chip">Sold out</span> : null}
              {e.featured ? <span className="ticket-chip">Editor’s pick</span> : null}
            </div>
          </div>
        </div>
        <WaveBand className="absolute inset-x-0 -bottom-px h-7 w-full sm:h-10" fill="var(--color-cream)" crest="color-mix(in srgb, var(--color-cream) 45%, transparent)" />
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
          <h2 className="display display-print mt-10 text-[2.2rem] sm:text-[2.6rem]">About the event</h2>
          {e.description ? (
            <ExpandableText text={e.description} className="prose-sommr mt-4 max-w-2xl" />
          ) : (
            <p className="mt-4 text-ink-3">The organiser hasn’t shared a description. Check the ticket page for details.</p>
          )}
        </div>

        <aside className="stagger space-y-4" style={{ ['--stagger' as string]: '120ms' }}>
          <div className="ticket-wrap" style={{ ['--i' as string]: 2 }}>
          <div className="ticket ticket-v flex flex-col bg-paper">
          <div className="space-y-4 p-6 pb-7">
            <p className="hand text-[1.05rem] uppercase tracking-[0.14em] text-brick">{ended ? 'This one’s done' : 'Admit one'}</p>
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
          <div className={`ticket-stub flex h-[4.75rem] items-center justify-between gap-4 px-6 ${tone.stub}`}>
            <StubDate event={e} />
            <Barcode className="h-8 !w-24" />
          </div>
          </div>
          </div>
          <div className="space-y-4">
            {!ended && e.status === 'published' ? (
              <div className="rounded-[12px] border-2 border-ink bg-sea-soft p-4">
                <p className="mb-3 text-sm font-medium text-ink-2">Going with friends? Send it to the group chat.</p>
                <WhatsAppButton
                  text={`${e.title}
${eventDateLine(e)}${eventWhere(e) ? ` · ${eventWhere(e)}` : ''}
Who’s keen?`}
                  url={absoluteUrl(`/events/${e.id}`)}
                  eventId={e.id}
                  className="btn w-full border-[1.5px] border-ink bg-[#25d366] font-bold text-ink hover:bg-[#1fc15c]"
                />
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              {!(e.ticket_url && !ended && e.status === 'published') ? (
                <SaveButton saved={e.saved} onToggle={saveEventAction.bind(null, e.id)} label={e.title} size="sm" />
              ) : null}
              {!ended ? (
                <TrackedLink event="calendar_add" eventId={e.id} href={`/api/events/${e.id}/ics`} className="btn btn-ghost btn-sm">
                  <CalendarPlus size={16} aria-hidden="true" /> Add to calendar
                </TrackedLink>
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
