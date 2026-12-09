import { formatDayNumber, formatMonthShort, formatWeekday } from '@/lib/time';
import { getEvent, priceLabel } from '@/server/events/service';
import { C, OG_SIZE, PHOTO, SiteCard, Wordmark, ogImage, oneLine, photoDataUrl } from '@/server/og';
import { PUBLIC_EVENT_STATUSES, eventDateLine, eventWhere } from '@/server/seo';
import { getCategoryMap } from '@/server/services/categories';

export const alt = 'Event on Somer';
export const size = OG_SIZE;
export const contentType = 'image/jpeg';

/** The link-preview card for an event: its photo (or date), title, when, where and price. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = await getEvent(id, null);
  // Drafts and pending submissions never leak into a preview.
  if (!e || !PUBLIC_EVENT_STATUSES.includes(e.status)) return ogImage(<SiteCard />);

  const [photo, categories] = await Promise.all([photoDataUrl(e.image_url ?? e.gallery[0]), getCategoryMap()]);
  const cat = categories.get(e.category_slug);
  const accent = cat?.color ?? C.sunDeep;
  const price = e.sold_out ? 'Sold out' : priceLabel(e);
  const where = eventWhere(e);
  const titleSize = e.title.length > 70 ? 50 : e.title.length > 42 ? 60 : 72;
  const badge = e.status === 'cancelled' ? 'Cancelled' : cat?.label;

  return ogImage(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: C.cream, fontFamily: 'Geist' }}>
      {/* Left: the organiser's photo, or a date panel in the category colour. */}
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
        <img src={photo} width={PHOTO.width} height={PHOTO.height} alt="" />
      ) : (
        <div
          style={{
            width: 420,
            height: 630,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            padding: 56,
            background: `linear-gradient(150deg, ${C.paper}, ${C.sand})`,
            borderRight: `1px solid ${C.sand}`,
            color: accent,
          }}
        >
          <div style={{ fontSize: 30, letterSpacing: 5 }}>{formatWeekday(e.starts_at).toUpperCase()}</div>
          <div style={{ fontFamily: 'Instrument Serif', fontSize: 220, lineHeight: 0.9 }}>{formatDayNumber(e.starts_at)}</div>
          <div style={{ fontSize: 40, letterSpacing: 6 }}>{formatMonthShort(e.starts_at)}</div>
        </div>
      )}

      {/* Right: the facts people decide on. */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '52px 56px 48px', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Wordmark size={32} />
          {badge ? (
            <div
              style={{
                display: 'flex',
                fontSize: 22,
                padding: '8px 18px',
                borderRadius: 999,
                background: e.status === 'cancelled' ? '#f6dcd6' : C.sunSoft,
                color: e.status === 'cancelled' ? '#9b2c1e' : C.sunDeep,
              }}
            >
              {oneLine(badge)}
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 28, color: C.sunDeep }}>{oneLine(eventDateLine(e))}</div>
          <div
            style={{
              fontFamily: 'Instrument Serif',
              fontSize: titleSize,
              lineHeight: 1.02,
              color: C.ink,
              display: 'block',
              lineClamp: 3,
              overflow: 'hidden',
              textDecoration: e.status === 'cancelled' ? 'line-through' : 'none',
            }}
          >
            {e.title}
          </div>
          {where ? <div style={{ fontSize: 28, color: C.ink2, display: 'flex' }}>{oneLine(where.length > 60 ? where.slice(0, 59).trimEnd() + '…' : where)}</div> : null}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {price ? (
            <div style={{ display: 'flex', fontSize: 30, padding: '10px 22px', borderRadius: 999, background: C.seaSoft, color: C.seaDeep }}>{oneLine(price)}</div>
          ) : (
            <div style={{ display: 'flex' }} />
          )}
          <div style={{ fontSize: 22, color: C.ink3 }}>{oneLine('What’s on this summer')}</div>
        </div>
      </div>
    </div>,
  );
}
