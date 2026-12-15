import Link from 'next/link';
import { ViewTransition } from 'react';
import { MapPin } from 'lucide-react';
import { SummerArt, summerTone } from '@/components/ui/SummerArt';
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

function DatePanel({ event, tall = false }: { event: EventRow; category?: CategoryLite; tall?: boolean }) {
  // Events without a photo get a summer-coloured date block with a line drawing.
  const tone = summerTone(event.id);
  return (
    <div className={`relative flex ${tall ? 'aspect-[16/10]' : 'h-full'} w-full items-end overflow-hidden p-4`} style={{ background: tone.bg }}>
      <span className="absolute bottom-3 right-3" style={{ color: tone.ink }}>
        <SummerArt name={tone.art} size={tall ? 84 : 132} stroke={1.1} />
      </span>
      {(() => {
        const b = dateBlock(event);
        if (!b.multi) {
          return (
            <div className="relative leading-none text-ink">
              <span className="block text-[0.95rem] font-bold tracking-[-0.01em]">{formatMonthShort(event.starts_at)}</span>
              <span className="display block text-[5.5rem] font-black tracking-[-0.06em]">{formatDayNumber(event.starts_at)}</span>
            </div>
          );
        }
        // Longer runs show the first and last day, so nobody reads the opening date as the only one.
        if (b.from.month === b.to.month) {
          return (
            <div className="relative leading-none text-ink">
              <span className="block text-[0.95rem] font-bold tracking-[-0.01em]">{b.from.month}</span>
              <span className="display block text-[3.6rem] font-black tracking-[-0.05em]">
                {b.from.day}–{b.to.day}
              </span>
            </div>
          );
        }
        return (
          <div className="relative leading-[0.95] text-ink">
            <span className="display block text-[2.4rem] font-black tracking-[-0.04em]">{b.from.day} {b.from.month}</span>
            <span className="display block text-[2.4rem] font-black tracking-[-0.04em]">– {b.to.day} {b.to.month}</span>
          </div>
        );
      })()}
    </div>
  );
}

/* Ticket stub colours, picked per event so a list reads like a fan of different tickets. All pass AA. */
const STUBS = ['bg-sea-deep text-cream', 'bg-sea text-ink', 'bg-lemon text-ink', 'bg-coral text-ink', 'bg-pink text-ink'] as const;
function stubTone(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return STUBS[Math.abs(h) % STUBS.length];
}

/** The date in hand-painted letters, as printed on a ticket stub. */
function StubDate({ event, row = false }: { event: EventRow; row?: boolean }) {
  const b = dateBlock(event);
  const big = row ? 'text-[2.6rem] sm:text-[3rem]' : 'text-[2.4rem]';
  if (!b.multi) {
    return (
      <span className={`flex ${row ? 'flex-col items-center' : 'items-baseline gap-2'} whitespace-nowrap leading-none`}>
        <span className="hand text-[0.95rem] uppercase tracking-[0.12em] opacity-90">{b.weekday}</span>
        <span className={`hand ${big} leading-[0.9]`}>{b.day}</span>
        <span className="hand text-[1.05rem] uppercase tracking-[0.12em]">{b.month}</span>
      </span>
    );
  }
  // Runs across two months: on the narrow row stub, stack the dates so neither gets cut off.
  if (row && b.from.month !== b.to.month) {
    return (
      <span className="flex flex-col items-center whitespace-nowrap leading-none">
        <span className="hand text-[1.25rem] uppercase sm:text-[1.45rem]">{b.from.day} {b.from.month}</span>
        <span className="hand my-0.5 text-[0.85rem] uppercase tracking-[0.12em] opacity-90">to</span>
        <span className="hand text-[1.25rem] uppercase sm:text-[1.45rem]">{b.to.day} {b.to.month}</span>
      </span>
    );
  }
  return (
    <span className={`flex ${row ? 'flex-col items-center' : 'items-baseline gap-2'} whitespace-nowrap leading-none`}>
      <span className="hand text-[0.95rem] uppercase tracking-[0.12em] opacity-90">Runs</span>
      <span className={`hand ${row ? 'text-[1.5rem] sm:text-[1.8rem]' : 'text-[1.6rem]'} leading-none`}>
        {b.from.month === b.to.month ? `${b.from.day}–${b.to.day}` : `${b.from.day} ${b.from.month} – ${b.to.day}`}
      </span>
      <span className="hand text-[1.05rem] uppercase tracking-[0.12em]">{b.to.month}</span>
    </span>
  );
}

/** Event card for scrollers and grids: a festival ticket. Photo and title up top, a perforated tear line, and a coloured stub with the date. */
export function EventCard({ event, category, className = '' }: { event: EventRow; category?: CategoryLite; className?: string }) {
  const price = priceLabel(event);
  const city = getCity(event.city_slug);
  return (
    <article className={`ticket-wrap group relative ${className}`}>
      <div className="ticket ticket-v flex h-full flex-col">
        <ViewTransition name={`event-media-${event.id}`} share="morph" default="none">
          <div className="relative aspect-[16/9] overflow-hidden bg-sand">
            {event.image_url ? (
              // Provider images (Ticketmaster, Quicket, organisers), resized by Next so phones get small files.
              <FallbackImage src={event.image_url} alt="" fallback={<DatePanel event={event} category={category} tall />} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
            ) : (
              <DatePanel event={event} category={category} tall />
            )}
            <div className="absolute right-3 top-3 z-10">
              <SaveButton saved={event.saved} onToggle={saveEventAction.bind(null, event.id)} label={event.title} size="sm" />
            </div>
            {event.featured ? <span className="sticker absolute left-3 top-3 bg-lemon text-ink">Editor’s pick</span> : null}
          </div>
        </ViewTransition>
        <div className="ticket-body flex flex-1 flex-col px-4 pb-4 pt-3.5">
          {category ? <p className="eyebrow text-[0.8rem]">{category.label}</p> : null}
          <h3 className="display mt-1 line-clamp-2 text-[1.35rem] leading-[1.08]">
            <Link href={`/events/${event.id}`} transitionTypes={['nav-forward']} className="after:absolute after:inset-0">
              {event.title}
            </Link>
          </h3>
          {event.venue_name || city ? (
            <p className="mt-2 flex items-center gap-1 truncate text-sm font-medium text-ink-2">
              <MapPin size={14} className="shrink-0 text-pink-deep" aria-hidden="true" />
              <span className="truncate">{[event.venue_name, city?.name].filter(Boolean).join(' · ')}</span>
            </p>
          ) : null}
        </div>
        <div className={`ticket-stub flex h-[4.75rem] items-center justify-between gap-3 px-4 ${stubTone(event.id)}`}>
          <StubDate event={event} />
          <span className="text-right leading-tight">
            <span className="hand block text-[1.05rem] uppercase tracking-[0.08em]">{isMultiDay(event) ? (event.all_day || event.time_tbc ? '' : startTime(event)) : startTime(event)}</span>
            {price ? <span className="block text-[0.8rem] font-bold opacity-90">{price}</span> : null}
          </span>
        </div>
      </div>
    </article>
  );
}

/** Row for the What's On list: a wide ticket with the photo, the details and a coloured date stub. */
export function EventRowItem({ event, category, showDistance }: { event: EventRow; category?: CategoryLite; showDistance?: boolean }) {
  const price = priceLabel(event);
  const city = getCity(event.city_slug);
  return (
    <article className="ticket-wrap group relative">
      <div className="ticket ticket-h flex items-stretch">
        {event.image_url ? (
          <div className="relative hidden w-40 shrink-0 overflow-hidden sm:block">
            <FallbackImage src={event.image_url} alt="" fill sizes="160px" className="object-cover transition-[scale] duration-700 ease-[var(--ease-soft)] group-hover:scale-[1.05]" />
          </div>
        ) : null}
        <div className="ticket-body min-w-0 flex-1 px-4 py-3.5 sm:px-5">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="eyebrow text-[0.8rem]">{rowWhen(event)}</p>
              <h3 className="display mt-1 line-clamp-2 text-[1.25rem] leading-[1.1] sm:text-[1.4rem]">
                <Link href={`/events/${event.id}`} transitionTypes={['nav-forward']} className="after:absolute after:inset-0">
                  {event.title}
                </Link>
              </h3>
            </div>
            <div className="relative z-10 shrink-0">
              <SaveButton saved={event.saved} onToggle={saveEventAction.bind(null, event.id)} label={event.title} size="sm" />
            </div>
          </div>
          <p className="mt-1.5 flex items-center gap-1 truncate text-sm font-medium text-ink-2">
            <MapPin size={14} className="shrink-0 text-pink-deep" aria-hidden="true" />
            <span className="truncate">
              {[event.venue_name, city?.name].filter(Boolean).join(' · ') || 'Venue to be confirmed'}
              {showDistance && event.distance_km != null ? ` · ${event.distance_km < 1 ? '<1' : Math.round(event.distance_km)} km` : ''}
            </span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {category ? <span className="tag">{category.label}</span> : null}
            {price ? <span className="tag tag-sea">{price}</span> : null}
            {event.featured ? <span className="tag tag-sun">Editor’s pick</span> : null}
          </div>
        </div>
        <div className={`ticket-stub grid w-[5.75rem] shrink-0 place-items-center px-2 sm:w-[7rem] ${stubTone(event.id)}`}>
          <StubDate event={event} row />
        </div>
      </div>
    </article>
  );
}

export { DatePanel };
