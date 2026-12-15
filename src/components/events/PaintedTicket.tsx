import Link from 'next/link';
import { SaveButton } from '@/components/common/SaveButton';
import type { CategoryLite } from '@/components/common/CategoryGlyph';
import { getCity } from '@/lib/cities';
import { dateBlock, isMultiDay } from '@/lib/event-dates';
import { saveEventAction } from '@/server/actions/activity';
import { priceLabel, type EventRow } from '@/server/events/service';
import { startTime } from '@/components/events/EventCard';

/**
 * The painted ticket colourways (art in public/art/painted). Body colours come from each painting's
 * background, darkened where needed so cream words pass WCAG AA; the art fades into it. `scene` is the
 * wide painting behind the event page's poster.
 */
export const PAINTED = {
  lights: { art: '/art/painted/ticket-lights.webp', scene: '/art/painted/scene-lights.webp', body: '#004d54', ink: 'light', stub: 'var(--color-lemon)' },
  braai: { art: '/art/painted/ticket-braai.webp', scene: '/art/painted/scene-market.webp', body: '#fbcd6b', ink: 'dark', stub: 'var(--color-sea)' },
  wave: { art: '/art/painted/ticket-wave.webp', scene: '/art/painted/scene-beach.webp', body: '#0b7480', ink: 'light', stub: 'var(--color-cream)' },
  disco: { art: '/art/painted/ticket-disco.webp', scene: '/art/painted/scene-night.webp', body: '#c9412c', ink: 'light', stub: '#ffd6e5' },
  palm: { art: '/art/painted/ticket-palm.webp', scene: '/art/painted/scene-market.webp', body: '#fff2d0', ink: 'dark', stub: 'var(--color-coral)' },
  night: { art: '/art/painted/ticket-night.webp', scene: '/art/painted/scene-night.webp', body: '#3f1538', ink: 'light', stub: 'var(--color-pink)' },
  surf: { art: '/art/painted/ticket-surf.webp', scene: '/art/painted/scene-beach.webp', body: '#c41c5e', ink: 'light', stub: 'var(--color-lemon)' },
  protea: { art: '/art/painted/ticket-protea.webp', scene: '/art/painted/scene-outdoors.webp', body: '#056b5c', ink: 'light', stub: 'var(--color-cream)' },
} as const;
export type PaintedKind = keyof typeof PAINTED;

/** Order used down a list: each ticket differs in painting, body and stub colour from the ones next to it. */
const KINDS = Object.keys(PAINTED) as PaintedKind[];

/** The painting for a single event on its own page: its kind of event first, then its id. */
const KIND_BY_CATEGORY: Record<string, PaintedKind> = {
  djs: 'night',
  party: 'disco',
  music: 'lights',
  live: 'lights',
  festival: 'surf',
  'christmas-market': 'lights',
  'food-market': 'braai',
  outdoor: 'protea',
  sport: 'wave',
  community: 'palm',
};

/** In a list (index given), tickets take the colourways in turn so no two neighbours match. */
export function paintedKind(e: Pick<EventRow, 'id' | 'category_slug'>, index?: number): PaintedKind {
  if (index != null) return KINDS[index % KINDS.length];
  const k = KIND_BY_CATEGORY[e.category_slug];
  if (k) return k;
  let h = 0;
  for (let i = 0; i < e.id.length; i++) h = (h * 31 + e.id.charCodeAt(i)) | 0;
  return KINDS[Math.abs(h) % KINDS.length];
}

/** The stub's date in poster capitals: '20 DEC / SAT' for one day, '4 DEC / to 3 JAN' for a run. */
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

/**
 * An event as a painted festival ticket: the painting fades into a coloured body with the name in
 * tall capitals and the city in script, a tear line, and a stub with the date, price and a barcode.
 * It lays itself out from its own width (container query): wide in lists, stacked in narrow columns.
 */
export function PaintedTicket({ event, category, showDistance, headingLevel = 3, index }: { event: EventRow; category?: CategoryLite; showDistance?: boolean; headingLevel?: 2 | 3; index?: number }) {
  const kind = PAINTED[paintedKind(event, index)];
  const city = getCity(event.city_slug);
  const price = priceLabel(event);
  const time = isMultiDay(event) ? (event.all_day || event.time_tbc ? null : `From ${startTime(event)}`) : startTime(event);
  const H = headingLevel === 2 ? 'h2' : 'h3';
  const long = event.title.length > 26;
  return (
    <article className="pt-wrap group">
      <div className="pt" data-ink={kind.ink} style={{ ['--pt-body' as string]: kind.body, ['--pt-stub' as string]: kind.stub, ['--pt-art' as string]: `url(${kind.art})` }}>
        <div className="pt-body">
          <span className="pt-art" aria-hidden="true" />
          <div className="pt-text">
            {category ? <p className="pt-kicker">{category.label}</p> : null}
            <H className={`pt-title ${long ? 'pt-title-long' : ''}`}>
              <Link href={`/events/${event.id}`} transitionTypes={['nav-forward']} className="after:absolute after:inset-0 focus-visible:outline-none">
                {event.title}
              </Link>
            </H>
            {city ? <p className="pt-city script">{city.name}</p> : null}
            <p className="pt-venue">
              {event.venue_name || 'Venue to be confirmed'}
              {showDistance && event.distance_km != null ? ` · ${event.distance_km < 1 ? '<1' : Math.round(event.distance_km)} km` : ''}
            </p>
          </div>
          <div className="pt-save">
            <SaveButton saved={event.saved} onToggle={saveEventAction.bind(null, event.id)} label={event.title} size="sm" />
          </div>
        </div>
        <div className="pt-stub">
          {event.featured ? <span className="pt-pick">Editor’s pick</span> : null}
          <TicketDate event={event} />
          <span className="pt-meta">
            {time ? <span className="pt-time">{time}</span> : null}
            {price ? <span className="pt-price">{price}</span> : null}
          </span>
          <span className="barcode pt-barcode" aria-hidden="true" />
        </div>
      </div>
    </article>
  );
}
