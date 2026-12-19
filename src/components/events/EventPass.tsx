import Image from 'next/image';
import Link from 'next/link';
import { SaveButton } from '@/components/common/SaveButton';
import type { CategoryLite } from '@/components/common/CategoryGlyph';
import { getCity } from '@/lib/cities';
import { dateBlock, isMultiDay } from '@/lib/event-dates';
import { saveEventAction } from '@/server/actions/activity';
import { priceLabel, type EventRow } from '@/server/events/service';
import { startTime } from '@/components/events/EventCard';

export function TicketDate({ event }: { event: EventRow }) {
  const b = dateBlock(event);
  if (!b.multi)
    return (
      <span className="pt-date">
        {b.day} {b.month}
        <small>{b.weekday}</small>
      </span>
    );
  return (
    <span className="pt-date">
      {b.from.day} {b.from.month}
      <small>to {b.to.day} {b.to.month}</small>
    </span>
  );
}

/** Use only organiser imagery. The print pattern remains visible without a photo. */
export function NightPhoto({event}: {event: Pick<EventRow,'image_url'|'gallery'>}) {
  const src = [event.image_url,...(event.gallery ?? [])].find(url=>url?.startsWith('https://') || url?.startsWith('/photos/'));
  return <span aria-hidden="true" className="show-photo">
    {src && <Image fill sizes="(max-width: 700px) 90vw, 940px" src={src} alt=""/>}
  </span>;
}

export function EventPass({ event, category, showDistance, headingLevel = 3, index, returnTo }: { event: EventRow; category?: CategoryLite; showDistance?: boolean; headingLevel?: 2 | 3; index?: number; returnTo?: string }) {
  const city = getCity(event.city_slug);
  const price = priceLabel(event);
  const time = isMultiDay(event) ? (event.all_day || event.time_tbc ? null : `From ${startTime(event)}`) : startTime(event);
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <article className="show-pass" data-tone={(index ?? 0) % 3}>
      <Link href={returnTo ? `/events/${event.id}?${new URLSearchParams({from: `${returnTo}#event-${event.id}`})}` : `/events/${event.id}`} transitionTypes={['nav-forward']}>
        <div className="show-front">
          <NightPhoto event={event}/>
          <small>{category?.label ?? 'Somer'} · {city?.name ?? 'South Africa'}{event.featured && ' / Editor’s pick'}</small>
          <H>{event.title}</H>
          <span>{event.venue_name || 'Venue to be confirmed'}{showDistance && event.distance_km != null && ' · '+(event.distance_km < 1 ? '<1' : Math.round(event.distance_km))+' km'}</span>
        </div>
        <div className="show-stub">
          <TicketDate event={event}/>
          {time && <span>{time}</span>}
          {price && <strong>{price}</strong>}
          <span className="barcode" aria-hidden="true"/>
        </div>
      </Link>
      <div className="show-save"><SaveButton saved={event.saved} onToggle={saveEventAction.bind(null,event.id)} label={event.title} size="sm"/></div>
    </article>
  );
}
