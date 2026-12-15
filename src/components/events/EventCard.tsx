import Link from 'next/link';
import { ViewTransition } from 'react';
import { MapPin } from 'lucide-react';
import { Braai, Camper, CurlWave, DiscoBall, Hibiscus, Palm, Protea, Sun, Surfboard } from '@/components/brand/Art';
import { SaveButton } from '@/components/common/SaveButton';
import { FallbackImage } from '@/components/common/FallbackImage';
import type { CategoryLite } from '@/components/common/CategoryGlyph';
import { getCity } from '@/lib/cities';
import { dateBlock, dateRangeLabel, effectiveEnd, isMultiDay, relativeLastDay, type EventTimes } from '@/lib/event-dates';
import { formatDayNumber, formatMonthShort, formatTime, relativeDay } from '@/lib/time';
import { saveEventAction } from '@/server/actions/activity';
import { priceLabel, type EventRow } from '@/server/events/service';

/** Start time as people should read it: never a made-up time when the organiser hasn't announced one. */
export function startTime(e: Pick<EventRow, 'starts_at' | 'all_day' | 'time_tbc'>): string {
  return e.all_day ? 'All day' : e.time_tbc ? 'Time TBC' : formatTime(e.starts_at);
}

/**
 * When an event happens, as one short line. Multi-day events (festivals, a show's season,
 * week-long markets) always show their first and last day, so one that opened weeks ago
 * never looks like it is already over.
 */
export function eventWhen(e: EventTimes, now: Date = new Date()): string {
  if (isMultiDay(e)) {
    const range = dateRangeLabel(e);
    if (e.starts_at > now) return range;
    return relativeLastDay(e, now) === 'Today' ? `Last day today · ${range}` : `On now · ${range}`;
  }
  const day = relativeDay(e.starts_at, now);
  if (e.all_day) return `${day} · All day`;
  return `${day} · ${startTime(e)}`;
}

/** The time line on list rows: '19:00 – 22:00' for one day, 'Thu 3 Dec – Thu 24 Dec · 19:00' for longer runs. */
export function rowWhen(e: EventTimes): string {
  if (isMultiDay(e)) return e.all_day || e.time_tbc ? dateRangeLabel(e) : `${dateRangeLabel(e)} · ${startTime(e)}`;
  const end = e.ends_at && !e.all_day && !e.time_tbc && effectiveEnd(e) === e.ends_at ? ` – ${formatTime(e.ends_at)}` : '';
  return `${startTime(e)}${end}`;
}

/**
 * The small coloured date block on list rows: the day for one-day events, first and
 * last day for longer runs ('3–24 DEC', or '28 NOV – 3 JAN' across months).
 */
export function EventDateBlock({ event, size = 'md' }: { event: EventRow; size?: 'sm' | 'md' }) {
  const b = dateBlock(event);
  const small = size === 'sm';
  const box = small ? 'w-14 rounded-xl py-1.5' : 'w-16 rounded-2xl py-2 sm:w-[4.5rem]';
  const label = small ? 'text-[0.68rem]' : 'text-[0.72rem]';
  const big = small ? 'text-[1.5rem]' : 'text-[2rem]';
  return (
    <span className={`flex shrink-0 flex-col items-center justify-center bg-lemon text-center text-ink ${box}`}>
      {!b.multi ? (
        <>
          <span className={`${label} font-semibold text-ink-2`}>{b.weekday}</span>
          <span className={`display ${big} leading-none`}>{b.day}</span>
          {small ? null : <span className={`${label} font-semibold text-ink-2`}>{b.month}</span>}
        </>
      ) : b.from.month === b.to.month ? (
        <>
          <span className={`${label} font-semibold text-ink-2`}>Runs</span>
          <span className={`display ${small ? 'text-[1.05rem]' : 'text-[1.2rem] sm:text-[1.45rem]'} leading-none tracking-[-0.03em]`}>
            {b.from.day}–{b.to.day}
          </span>
          <span className={`${label} font-semibold text-ink-2`}>{b.from.month}</span>
        </>
      ) : (
        <>
          <span className={`display ${small ? 'text-[0.8rem]' : 'text-[0.95rem]'} leading-tight`}>{b.from.day} {b.from.month}</span>
          <span className={`${label} font-semibold leading-none text-ink-2`}>to</span>
          <span className={`display ${small ? 'text-[0.8rem]' : 'text-[0.95rem]'} leading-tight`}>{b.to.day} {b.to.month}</span>
        </>
      )}
    </span>
  );
}

/* Ticket colourways, picked per event so a list reads like a fan of different tickets from the
   same festival. Body, stub and art colours; every pair of words and paper passes WCAG AA. */
const TONES = [
  { body: 'bg-lemon text-ink', stub: 'bg-pink-deep text-cream', panel: 'var(--color-pink)', art: 'sun' },
  { body: 'bg-sea text-ink', stub: 'bg-lemon text-ink', panel: 'var(--color-sea-deep)', art: 'hibiscus' },
  { body: 'bg-pink-deep text-cream', stub: 'bg-lemon text-ink', panel: 'var(--color-lemon)', art: 'palm' },
  { body: 'bg-sea-deep text-cream', stub: 'bg-coral text-ink', panel: 'var(--color-pink)', art: 'disco' },
  { body: 'bg-coral text-ink', stub: 'bg-lemon text-ink', panel: 'var(--color-sea)', art: 'wave' },
  { body: 'bg-paper text-ink', stub: 'bg-sea text-ink', panel: 'var(--color-coral)', art: 'protea' },
] as const;
type Tone = (typeof TONES)[number];
function toneFor(id: string): Tone {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return TONES[Math.abs(h) % TONES.length];
}

/** The drawing for an event's kind: a disco ball for parties, a braai for food markets and so on. */
const CATEGORY_ART: Record<string, 'sun' | 'hibiscus' | 'palm' | 'disco' | 'wave' | 'protea' | 'braai' | 'board' | 'camper'> = {
  djs: 'disco',
  party: 'disco',
  music: 'sun',
  festival: 'hibiscus',
  'food-market': 'braai',
  'christmas-market': 'protea',
  outdoor: 'palm',
  sport: 'board',
  community: 'camper',
  live: 'sun',
};

function TicketArt({ kind, className = '' }: { kind: string; className?: string }) {
  switch (kind) {
    case 'disco':
      return <DiscoBall className={className} />;
    case 'hibiscus':
      return <Hibiscus className={className} />;
    case 'palm':
      return <Palm className={className} sway={false} />;
    case 'wave':
      return <CurlWave className={className} />;
    case 'protea':
      return <Protea className={className} />;
    case 'braai':
      return <Braai className={className} />;
    case 'board':
      return <Surfboard className={`${className} rotate-[24deg]`} />;
    case 'camper':
      return <Camper className={className} boards />;
    default:
      return <Sun className={className} spin={false} stripe="var(--color-coral)" />;
  }
}

/** The poster panel for events without a photo: the event's drawing on a block of colour, with the date. */
function DatePanel({ event, tall = false }: { event: EventRow; category?: CategoryLite; tall?: boolean }) {
  const tone = toneFor(event.id);
  const art = CATEGORY_ART[event.category_slug] ?? tone.art;
  const b = dateBlock(event);
  return (
    <div className={`relative flex ${tall ? 'aspect-[16/10]' : 'h-full'} w-full items-end overflow-hidden p-4`} style={{ background: tone.panel }}>
      <span className="scene-dots absolute inset-0" aria-hidden="true" />
      <TicketArt kind={art} className={`absolute -right-[6%] ${art === 'camper' ? 'bottom-[4%] w-[78%]' : '-bottom-[10%] h-[96%]'}`} />
      <div className="poster-date relative leading-none">
        {!b.multi ? (
          <>
            <span className="hand block text-[1.15rem] uppercase tracking-[0.08em]">{formatMonthShort(event.starts_at)}</span>
            <span className="hand block text-[5rem] leading-[0.86]">{formatDayNumber(event.starts_at)}</span>
          </>
        ) : (
          <>
            <span className="hand block text-[1.15rem] uppercase tracking-[0.08em]">{b.from.month === b.to.month ? b.from.month : 'Runs'}</span>
            <span className={`hand block uppercase leading-[0.9] ${b.from.month === b.to.month ? 'text-[2.8rem]' : 'text-[1.7rem]'}`}>
              {b.from.month === b.to.month ? `${b.from.day}–${b.to.day}` : `${b.from.day} ${b.from.month} – ${b.to.day} ${b.to.month}`}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/** The date in condensed poster capitals, as printed on a ticket stub. */
function StubDate({ event, row = false }: { event: EventRow; row?: boolean }) {
  const b = dateBlock(event);
  if (!b.multi) {
    return (
      <span className={`flex ${row ? 'flex-col items-center' : 'items-baseline gap-2'} whitespace-nowrap leading-none`}>
        <span className="hand text-[0.95rem] uppercase tracking-[0.1em] opacity-90">{b.weekday}</span>
        <span className={`hand ${row ? 'text-[3rem] sm:text-[3.4rem]' : 'text-[2.4rem]'} leading-[0.9]`}>{b.day}</span>
        <span className="hand text-[1.05rem] uppercase tracking-[0.1em]">{b.month}</span>
      </span>
    );
  }
  // Runs across two months: stack the dates on the narrow row stub so neither gets cut off.
  if (row && b.from.month !== b.to.month) {
    return (
      <span className="flex flex-col items-center whitespace-nowrap leading-none">
        <span className="hand text-[1.3rem] uppercase sm:text-[1.5rem]">{b.from.day} {b.from.month}</span>
        <span className="hand my-0.5 text-[0.85rem] uppercase tracking-[0.12em] opacity-90">to</span>
        <span className="hand text-[1.3rem] uppercase sm:text-[1.5rem]">{b.to.day} {b.to.month}</span>
      </span>
    );
  }
  return (
    <span className={`flex ${row ? 'flex-col items-center' : 'items-baseline gap-2'} whitespace-nowrap leading-none`}>
      <span className="hand text-[0.95rem] uppercase tracking-[0.1em] opacity-90">Runs</span>
      <span className={`hand ${row ? 'text-[1.6rem] sm:text-[1.9rem]' : 'text-[1.6rem]'} leading-none`}>
        {b.from.month === b.to.month ? `${b.from.day}–${b.to.day}` : `${b.from.day} ${b.from.month} – ${b.to.day}`}
      </span>
      <span className="hand text-[1.05rem] uppercase tracking-[0.1em]">{b.to.month}</span>
    </span>
  );
}

/** Decorative barcode, like the tear-off part of a festival ticket. */
function Barcode({ className = '' }: { className?: string }) {
  return <span className={`barcode ${className}`} aria-hidden="true" />;
}

/** Event card for scrollers and grids: a festival ticket. The poster (photo or drawing) up top, the name in tall capitals, a tear line and a stub with the date. */
export function EventCard({ event, category, className = '' }: { event: EventRow; category?: CategoryLite; className?: string }) {
  const price = priceLabel(event);
  const city = getCity(event.city_slug);
  const tone = toneFor(event.id);
  return (
    <article className={`ticket-wrap group relative ${className}`}>
      <div className={`ticket ticket-v flex h-full flex-col ${tone.body}`}>
        <ViewTransition name={`event-media-${event.id}`} share="morph" default="none">
          <div className="relative m-2 mb-0 aspect-[16/10] overflow-hidden rounded-[8px] bg-sand">
            {event.image_url ? (
              // Provider images (Ticketmaster, Quicket, organisers), resized by Next so phones get small files.
              <FallbackImage src={event.image_url} alt="" fallback={<DatePanel event={event} category={category} tall />} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
            ) : (
              <DatePanel event={event} category={category} tall />
            )}
            <div className="absolute right-2 top-2 z-10">
              <SaveButton saved={event.saved} onToggle={saveEventAction.bind(null, event.id)} label={event.title} size="sm" />
            </div>
            {event.featured ? <span className="sticker absolute left-2 top-2 -rotate-3 bg-lemon text-ink">Editor’s pick</span> : null}
          </div>
        </ViewTransition>
        <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
          {category ? <p className="hand text-[0.92rem] uppercase tracking-[0.1em] opacity-85">{category.label}</p> : null}
          <h3 className="hand mt-0.5 line-clamp-2 text-[1.6rem] uppercase leading-[1.02] tracking-[0.01em]">
            <Link href={`/events/${event.id}`} transitionTypes={['nav-forward']} className="after:absolute after:inset-0">
              {event.title}
            </Link>
          </h3>
          {event.venue_name || city ? (
            <p className="mt-2 flex items-center gap-1 truncate text-sm font-semibold">
              <MapPin size={14} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{[event.venue_name, city?.name].filter(Boolean).join(', ')}</span>
            </p>
          ) : null}
        </div>
        <div className={`ticket-stub flex h-[4.75rem] items-center justify-between gap-3 px-4 ${tone.stub}`}>
          <StubDate event={event} />
          <span className="flex items-center gap-3 text-right leading-tight">
            <span>
              <span className="hand block text-[1.05rem] uppercase tracking-[0.08em]">{isMultiDay(event) ? (event.all_day || event.time_tbc ? '' : startTime(event)) : startTime(event)}</span>
              {price ? <span className="block text-[0.8rem] font-bold opacity-90">{price}</span> : null}
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}

/** Row for the What's On list: a wide festival ticket with the poster, the name in tall capitals, the city in script, and a stub with the date. */
export function EventRowItem({ event, category, showDistance }: { event: EventRow; category?: CategoryLite; showDistance?: boolean }) {
  const price = priceLabel(event);
  const city = getCity(event.city_slug);
  const tone = toneFor(event.id);
  return (
    <article className="ticket-wrap group relative">
      <div className={`ticket ticket-h flex items-stretch ${tone.body}`}>
        <div className="relative m-2 mr-0 hidden w-44 shrink-0 overflow-hidden rounded-[8px] sm:block lg:w-56">
          {event.image_url ? (
            <FallbackImage src={event.image_url} alt="" fallback={<DatePanel event={event} category={category} />} fill sizes="224px" className="object-cover transition-[scale] duration-700 ease-[var(--ease-soft)] group-hover:scale-[1.05]" />
          ) : (
            <DatePanel event={event} category={category} />
          )}
        </div>
        <div className="relative min-w-0 flex-1 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="hand text-[0.95rem] uppercase tracking-[0.1em] opacity-90">
                {rowWhen(event)}
                {category ? <span className="opacity-80"> · {category.label}</span> : null}
              </p>
              <h3 className="hand mt-1 line-clamp-2 text-[1.55rem] uppercase leading-[1.02] sm:text-[2rem]">
                <Link href={`/events/${event.id}`} transitionTypes={['nav-forward']} className="after:absolute after:inset-0">
                  {event.title}
                </Link>
              </h3>
            </div>
            <div className="relative z-10 shrink-0">
              <SaveButton saved={event.saved} onToggle={saveEventAction.bind(null, event.id)} label={event.title} size="sm" />
            </div>
          </div>
          <p className="mt-1.5 flex items-center gap-1 truncate text-sm font-semibold">
            <MapPin size={14} className="shrink-0" aria-hidden="true" />
            <span className="truncate">
              {[event.venue_name, city?.name].filter(Boolean).join(', ') || 'Venue to be confirmed'}
              {showDistance && event.distance_km != null ? ` · ${event.distance_km < 1 ? '<1' : Math.round(event.distance_km)} km` : ''}
            </span>
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {price ? <span className="ticket-chip">{price}</span> : null}
            {event.featured ? <span className="ticket-chip">Editor’s pick</span> : null}
          </div>
        </div>
        <div className={`ticket-stub relative grid w-[5.75rem] shrink-0 place-items-center px-2 sm:w-[8rem] ${tone.stub}`}>
          <StubDate event={event} row />
          <Barcode className="absolute bottom-2.5 left-1/2 hidden -translate-x-1/2 sm:block" />
        </div>
      </div>
    </article>
  );
}

export { DatePanel, toneFor, TicketArt, StubDate, Barcode };

/** The drawing kind for an event: its category first, then its colourway. */
export function artFor(event: Pick<EventRow, "id" | "category_slug">): string {
  return CATEGORY_ART[event.category_slug] ?? toneFor(event.id).art;
}
