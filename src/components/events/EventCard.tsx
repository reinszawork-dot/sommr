import Link from 'next/link';
import { ViewTransition } from 'react';
import { MapPin } from 'lucide-react';
import { SummerArt, summerTone } from '@/components/ui/SummerArt';
import { SaveButton } from '@/components/common/SaveButton';
import { FallbackImage } from '@/components/common/FallbackImage';
import type { CategoryLite } from '@/components/common/CategoryGlyph';
import { getCity } from '@/lib/cities';
import { formatDayNumber, formatMonthShort, formatTime, formatWeekday, relativeDay } from '@/lib/time';
import { saveEventAction } from '@/server/actions/activity';
import { priceLabel, type EventRow } from '@/server/events/service';

/** Start time as people should read it: never a made-up time when the organiser hasn't announced one. */
export function startTime(e: Pick<EventRow, 'starts_at' | 'all_day' | 'time_tbc'>): string {
  return e.all_day ? 'All day' : e.time_tbc ? 'Time TBC' : formatTime(e.starts_at);
}

export function eventWhen(e: Pick<EventRow, 'starts_at' | 'all_day' | 'ends_at' | 'time_tbc'>): string {
  const day = relativeDay(e.starts_at);
  const lastDay = e.ends_at ? relativeDay(e.ends_at) : day;
  // Multi-day events (festivals, week-long markets) stay listed until they end, so say so.
  if (lastDay !== day) {
    if (e.starts_at > new Date()) return `${day} – ${lastDay}`;
    return lastDay === 'Today' ? 'On now · last day today' : `On now · until ${lastDay}`;
  }
  if (e.all_day) return `${day} · All day`;
  return `${day} · ${startTime(e)}`;
}

function DatePanel({ event, tall = false }: { event: EventRow; category?: CategoryLite; tall?: boolean }) {
  // Events without a photo get a summer-coloured date block with a line drawing.
  const tone = summerTone(event.id);
  return (
    <div className={`relative flex ${tall ? 'aspect-[16/10]' : 'h-full'} w-full items-end overflow-hidden p-4`} style={{ background: tone.bg }}>
      <span className="absolute bottom-3 right-3" style={{ color: tone.ink }}>
        <SummerArt name={tone.art} size={tall ? 84 : 132} stroke={1.1} />
      </span>
      <div className="relative leading-none text-ink">
        <span className="block text-[0.95rem] font-bold tracking-[-0.01em]">{formatMonthShort(event.starts_at)}</span>
        <span className="display block text-[5.5rem] font-black tracking-[-0.06em]">{formatDayNumber(event.starts_at)}</span>
      </div>
    </div>
  );
}

/** Vertical event card for scrollers and grids. */
export function EventCard({ event, category, className = '' }: { event: EventRow; category?: CategoryLite; className?: string }) {
  const price = priceLabel(event);
  const city = getCity(event.city_slug);
  return (
    <article data-tilt="3" data-tilt-glare="" className={`group relative flex flex-col rounded-md ${className}`}>
      <ViewTransition name={`event-media-${event.id}`} share="morph" default="none">
      <div className="relative aspect-[16/10] overflow-hidden rounded-md bg-sand">
        {event.image_url ? (
          // Provider images (Ticketmaster, Quicket, organisers), resized by Next so phones get small files.
          <FallbackImage src={event.image_url} alt="" fallback={<DatePanel event={event} category={category} tall />} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
        ) : (
          <DatePanel event={event} category={category} tall />
        )}
        <div className="absolute right-3 top-3 z-10">
          <SaveButton saved={event.saved} onToggle={saveEventAction.bind(null, event.id)} label={event.title} size="sm" />
        </div>
        {event.featured ? <span className="sticker absolute left-3 top-3 border-2 border-coral bg-white text-coral">Editor’s pick</span> : null}
      </div>
      </ViewTransition>
      <div className="flex flex-1 flex-col pt-3">
        <p className="mark text-[0.8rem]">{eventWhen(event)}</p>
        <h3 className="mt-1.5 line-clamp-2 text-[1.05rem] font-semibold leading-snug">
          <Link href={`/events/${event.id}`} transitionTypes={['nav-forward']} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>
        {event.venue_name || city ? (
          <p className="mt-1.5 flex items-center gap-1 truncate text-sm text-ink-3">
            <MapPin size={13} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{[event.venue_name, city?.name].filter(Boolean).join(' · ')}</span>
          </p>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
          {category ? <span className="tag">{category.label}</span> : null}
          {price ? <span className="tag tag-sea">{price}</span> : null}
        </div>
      </div>
    </article>
  );
}

/** Horizontal row for the What's On list. */
export function EventRowItem({ event, category, showDistance }: { event: EventRow; category?: CategoryLite; showDistance?: boolean }) {
  const price = priceLabel(event);
  const city = getCity(event.city_slug);
  return (
    <article className="card card-hover group relative flex items-stretch gap-4 overflow-hidden p-3 sm:p-4">
      <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-2xl py-2 text-center sm:w-[4.5rem]" style={{ background: summerTone(event.id).bg }}>
        <span className="text-[0.72rem] font-semibold text-ink-2">{formatWeekday(event.starts_at)}</span>
        <span className="display text-[2rem] leading-none">{formatDayNumber(event.starts_at)}</span>
        <span className="text-[0.72rem] font-semibold text-ink-2">{formatMonthShort(event.starts_at)}</span>
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <p className="mark text-[0.78rem]">
          {startTime(event)}
          {event.ends_at && !event.all_day && !event.time_tbc && formatDayNumber(event.ends_at) === formatDayNumber(event.starts_at) ? ` – ${formatTime(event.ends_at)}` : ''}
        </p>
        <h3 className="mt-0.5 line-clamp-2 font-semibold leading-snug">
          <Link href={`/events/${event.id}`} transitionTypes={['nav-forward']} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>
        <p className="mt-1 truncate text-sm text-ink-3">
          {[event.venue_name, city?.name].filter(Boolean).join(' · ') || 'Venue to be confirmed'}
          {showDistance && event.distance_km != null ? ` · ${event.distance_km < 1 ? '<1' : Math.round(event.distance_km)} km` : ''}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {category ? <span className="tag">{category.label}</span> : null}
          {price ? <span className="tag tag-sea">{price}</span> : null}
          {event.featured ? <span className="tag tag-sun">Editor’s pick</span> : null}
        </div>
      </div>
      {event.image_url ? (
        <FallbackImage src={event.image_url} alt="" width={288} height={216} sizes="144px" className="hidden h-auto w-36 shrink-0 rounded-2xl object-cover transition-[scale] duration-700 ease-[var(--ease-soft)] group-hover:scale-[1.03] sm:block" />
      ) : null}
      <div className="relative z-10 self-start">
        <SaveButton saved={event.saved} onToggle={saveEventAction.bind(null, event.id)} label={event.title} size="sm" />
      </div>
    </article>
  );
}

export { DatePanel };
