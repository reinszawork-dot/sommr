import 'server-only';
import { eventEndSql, isMultiDay, lastDay } from '@/lib/event-dates';
import { getCity } from '@/lib/cities';
import { dateKey, formatDayNumber, formatLongDate, formatMonthShort, formatTime, toSaIso } from '@/lib/time';
import { query, sql } from './db';
import { env } from './env';
import { dateWindow, priceLabel, type EventRow } from './events/service';
import type { PlaceRow } from './places/service';

/**
 * Everything search engines and link previews (WhatsApp, Facebook, X, iMessage)
 * read about a page: descriptions, absolute URLs and schema.org structured data.
 * Only real fields from the database are used; nothing is filled in or guessed.
 */

export const SITE_NAME = 'Somer';

/** The public origin, e.g. https://mysomer.co.za (no trailing slash). */
export const siteUrl = (): string => env.APP_URL.replace(/\/+$/, '');

/** An absolute URL for a path or an already absolute URL. */
export function absoluteUrl(pathOrUrl: string): string {
  try {
    return new URL(pathOrUrl, siteUrl() + '/').toString();
  } catch {
    return siteUrl() + '/';
  }
}

/** Statuses a visitor may see on an event page (drafts and pending submissions stay hidden). */
export const PUBLIC_EVENT_STATUSES = ['published', 'cancelled', 'archived'];

const clip = (text: string, max: number) => {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).replace(/[\s,.;:–-]+$/, '') + '…';
};

/** When an event happens, in South African time, as one line: "Saturday 20 December · 18:30". */
export function eventDateLine(e: Pick<EventRow, 'starts_at' | 'ends_at' | 'all_day' | 'time_tbc'>): string {
  const day = isMultiDay(e) ? `${formatLongDate(e.starts_at)} – ${formatLongDate(lastDay(e))}` : formatLongDate(e.starts_at);
  if (e.all_day || e.time_tbc) return day;
  return `${day} · ${formatTime(e.starts_at)}`;
}

/** Where an event happens: "Kirstenbosch, Cape Town". */
export function eventWhere(e: Pick<EventRow, 'venue_name' | 'city_slug' | 'address'>): string | null {
  const city = getCity(e.city_slug)?.name ?? null;
  const parts = [e.venue_name ?? e.address, city].filter((p): p is string => !!p);
  return [...new Set(parts)].join(', ') || null;
}

/** The short summary used for search results and link previews (≤ 200 characters). */
export function eventDescription(e: EventRow): string {
  const price = e.sold_out ? 'Sold out' : priceLabel(e);
  const facts = [eventDateLine(e), eventWhere(e), price].filter(Boolean).join(' · ');
  const lead = e.status === 'cancelled' ? `Cancelled. ${facts}` : facts;
  if (!e.description) return lead;
  return clip(`${lead}. ${e.description}`, 200);
}

/** The short summary of a place for search results and link previews. */
export function placeDescription(p: Pick<PlaceRow, 'name' | 'description' | 'suburb' | 'city' | 'address'>): string {
  const where = [p.suburb, p.city].filter(Boolean).join(', ') || p.address;
  const lead = where ? `${p.name} in ${where}` : p.name;
  return clip(p.description ? `${lead}. ${p.description}` : `${lead}. Find it on the Somer map.`, 200);
}

/** The province of a South African city we know, for schema.org addressRegion. */
const province = (slug: string | null) => getCity(slug)?.province;

/**
 * schema.org Event for Google's event listings.
 * https://developers.google.com/search/docs/appearance/structured-data/event
 */
export function eventJsonLd(e: EventRow): Record<string, unknown> {
  const url = absoluteUrl(`/events/${e.id}`);
  const city = getCity(e.city_slug);
  const images = [e.image_url, ...e.gallery].filter((p): p is string => !!p).map(absoluteUrl);
  // All-day events use the plain calendar date, as Google asks; timed events carry the +02:00 offset.
  const dateOnly = e.all_day || e.time_tbc;
  const start = dateOnly ? dateKey(e.starts_at) : toSaIso(e.starts_at);
  const end = e.ends_at ? (dateOnly ? dateKey(e.ends_at) : toSaIso(e.ends_at)) : undefined;

  const address: Record<string, unknown> = {
    '@type': 'PostalAddress',
    ...(e.address ? { streetAddress: e.address } : {}),
    ...(city ? { addressLocality: city.name } : {}),
    ...(province(e.city_slug) ? { addressRegion: province(e.city_slug) } : {}),
    addressCountry: 'ZA',
  };

  const location: Record<string, unknown> = {
    '@type': 'Place',
    name: e.venue_name ?? e.address ?? city?.name ?? 'South Africa',
    address,
    ...(e.lat != null && e.lng != null ? { geo: { '@type': 'GeoCoordinates', latitude: e.lat, longitude: e.lng } } : {}),
  };

  // Offers only when we actually know a price or that entry is free.
  const free = e.is_free || (e.price_min === 0 && e.price_max === 0);
  const knownPrice = free || e.price_min != null;
  const offers = knownPrice
    ? {
        '@type': 'Offer',
        url: e.ticket_url ?? url,
        price: free ? 0 : e.price_min,
        priceCurrency: e.currency || 'ZAR',
        availability: e.sold_out ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
      }
    : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title,
    url,
    startDate: start,
    ...(end ? { endDate: end } : {}),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: e.status === 'cancelled' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    location,
    ...(e.description ? { description: clip(e.description, 5000) } : {}),
    ...(images.length ? { image: images } : {}),
    ...(offers ? { offers } : {}),
    ...(e.organiser ? { organizer: { '@type': 'Organization', name: e.organiser } } : {}),
    inLanguage: 'en-ZA',
  };
}

/**
 * The site-wide link-preview card (src/app/opengraph-image.tsx). A page that sets its own
 * openGraph or twitter fields replaces the inherited card, so those pages name it again.
 */
export const SITE_CARD = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: 'Somer: make this summer count. Events, places and summer challenges across South Africa.',
};

/** Somer's own Instagram account, linked from the Confess page. */
export const SITE_INSTAGRAM = 'https://www.instagram.com/mysomer';

/**
 * schema.org WebSite + Organization for the homepage, so Google can show "Somer"
 * as the site name and tell it apart from other "Somer"s.
 * https://developers.google.com/search/docs/appearance/site-names
 */
export function siteJsonLd(): Record<string, unknown> {
  const url = siteUrl() + '/';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${url}#website`,
        name: SITE_NAME,
        alternateName: ['mysomer', 'mysomer.co.za'],
        url,
        inLanguage: 'en-ZA',
        publisher: { '@id': `${url}#organization` },
      },
      {
        '@type': 'Organization',
        '@id': `${url}#organization`,
        name: SITE_NAME,
        url,
        logo: absoluteUrl('/apple-icon.png'),
        sameAs: [SITE_INSTAGRAM],
      },
    ],
  };
}

/** schema.org Place for a place page, from the fields we actually hold. */
export function placeJsonLd(
  p: Pick<PlaceRow, 'id' | 'name' | 'description' | 'address' | 'suburb' | 'city' | 'lat' | 'lng' | 'website' | 'phone' | 'image_url'>,
): Record<string, unknown> {
  const address = {
    '@type': 'PostalAddress',
    ...(p.address ? { streetAddress: p.address } : {}),
    ...(p.city || p.suburb ? { addressLocality: p.city ?? p.suburb } : {}),
    addressCountry: 'ZA',
  };
  return {
    '@context': 'https://schema.org',
    '@type': 'Place',
    name: p.name,
    url: absoluteUrl(`/places/${p.id}`),
    ...(p.description ? { description: clip(p.description, 5000) } : {}),
    address,
    geo: { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lng },
    ...(p.image_url ? { image: absoluteUrl(p.image_url) } : {}),
    ...(p.phone ? { telephone: p.phone } : {}),
    ...(p.website ? { sameAs: p.website } : {}),
  };
}

/** This (or the coming) weekend, Friday to Sunday in South African time: "11–13 Dec" or "30 Jan – 1 Feb". */
export function weekendLabel(now = new Date()): string {
  const sun = new Date(dateWindow('weekend', now).to.getTime() - 12 * 3_600_000);
  const fri = new Date(sun.getTime() - 2 * 86_400_000);
  const month = (d: Date) => formatMonthShort(d).charAt(0) + formatMonthShort(d).slice(1).toLowerCase();
  return month(fri) === month(sun)
    ? `${formatDayNumber(fri)}–${formatDayNumber(sun)} ${month(sun)}`
    : `${formatDayNumber(fri)} ${month(fri)} – ${formatDayNumber(sun)} ${month(sun)}`;
}

/** Search and preview summary for a city's weekend page, naming real events only. */
export function weekendDescription(cityName: string, events: Pick<EventRow, 'title' | 'starts_at'>[], now = new Date()): string {
  const when = `this weekend (${weekendLabel(now)})`;
  if (!events.length) return `Events in ${cityName} ${when}: gigs, markets, festivals and free things to do, updated daily on Somer.`;
  // Lead with what starts this weekend; shows and markets that opened weeks ago come after.
  const firstDay = dateKey(dateWindow('weekend', now).from);
  const fresh = (e: Pick<EventRow, 'starts_at'>) => (dateKey(e.starts_at) >= firstDay ? 0 : 1);
  const names = [...events].sort((a, b) => fresh(a) - fresh(b)).slice(0, 3).map((e) => e.title);
  const count = events.length === 1 ? '1 thing' : `${events.length} things`;
  return clip(`${count} to do in ${cityName} ${when}, including ${names.join(', ')}. Gigs, markets and free events, updated daily.`, 200);
}

/** schema.org ItemList pointing at each event page (which carries the full Event markup), for summary pages. */
export function eventListJsonLd(name: string, events: Pick<EventRow, 'id'>[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: events.slice(0, 50).map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/events/${e.id}`) })),
  };
}

/**
 * Escapes a URL for the sitemap. Next writes sitemap URLs into the XML as they are,
 * so a raw "&" (common in photo links like ?width=1200&format=jpeg) makes the whole
 * file unreadable to Google.
 */
export const xmlEscape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** Serialises JSON-LD for a <script> tag without letting any text close the tag. */
export const jsonLdHtml = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

/** Events for the sitemap: published events that haven't ended. Finished events drop out so search results only point to things people can still go to. */
export async function sitemapEvents(): Promise<{ id: string; updated_at: Date; image_url: string | null }[]> {
  return query(sql`
    select id, updated_at, image_url from events
    where status = 'published'
      and ${sql.raw(eventEndSql(''))} > now()
    order by starts_at
    limit 40000`);
}

/**
 * Places for the sitemap. Bare OpenStreetMap entries (a name and a pin) are thin pages,
 * so only places with something to read are listed: featured, described, or added by people.
 */
export async function sitemapPlaces(): Promise<{ id: string; updated_at: Date }[]> {
  return query(sql`
    select id, updated_at from places
    where status = 'published' and (featured or description is not null or source <> 'osm')
    order by featured desc, updated_at desc
    limit 10000`);
}
