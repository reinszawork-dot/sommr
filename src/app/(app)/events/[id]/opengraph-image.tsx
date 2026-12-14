import { dateBlock } from '@/lib/event-dates';
import { getEvent, priceLabel } from '@/server/events/service';
import { Art, C, OG_SIZE, PHOTO, Sticker, Wave, Wordmark, ogImage, oneLine, photoDataUrl, siteCardImage, toneFor } from '@/server/og';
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
  if (!e || !PUBLIC_EVENT_STATUSES.includes(e.status)) return siteCardImage();

  const [photo, categories] = await Promise.all([photoDataUrl(e.image_url ?? e.gallery[0]), getCategoryMap()]);
  const cat = categories.get(e.category_slug);
  const tone = toneFor(e.id);
  const price = e.sold_out ? 'Sold out' : priceLabel(e);
  const where = eventWhere(e);
  const titleSize = e.title.length > 70 ? 50 : e.title.length > 42 ? 62 : 76;
  const cancelled = e.status === 'cancelled';
  const badge = cancelled ? 'Cancelled' : cat?.label;

  return ogImage(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: C.white, fontFamily: 'Schibsted Grotesk' }}>
      {/* Left: the organiser's photo, or a summer-coloured date block with a line drawing. */}
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
        <img src={photo} width={PHOTO.width} height={PHOTO.height} alt="" />
      ) : (
        <div style={{ width: 420, height: 630, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 52, background: tone.bg, color: C.ink, position: 'relative' }}>
          <div style={{ position: 'absolute', right: 36, top: 44, display: 'flex' }}>
            <Art name={tone.art} size={190} color={tone.ink} stroke={1.1} />
          </div>
          {(() => {
            const b = dateBlock(e);
            if (!b.multi) {
              return (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ fontSize: 34, fontWeight: 800 }}>{b.month}</div>
                  <div style={{ fontSize: 230, fontWeight: 800, letterSpacing: -10, lineHeight: 0.85 }}>{b.day}</div>
                  <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10 }}>{b.weekday}</div>
                </div>
              );
            }
            // Longer runs: first and last day, so the preview never shows only an opening date that has passed.
            if (b.from.month === b.to.month) {
              return (
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <div style={{ fontSize: 34, fontWeight: 800 }}>{b.from.month}</div>
                  <div style={{ fontSize: 130, fontWeight: 800, letterSpacing: -6, lineHeight: 0.9 }}>{`${b.from.day}–${b.to.day}`}</div>
                </div>
              );
            }
            return (
              <div style={{ display: 'flex', flexDirection: 'column', fontSize: 84, fontWeight: 800, letterSpacing: -3, lineHeight: 0.95 }}>
                <div>{`${b.from.day} ${b.from.month}`}</div>
                <div>{`– ${b.to.day} ${b.to.month}`}</div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Right: the facts people decide on. */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '52px 56px 48px', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Wordmark size={32} />
          {badge ? <Sticker bg={cancelled ? C.coral : C.coralSoft} color={cancelled ? C.white : C.coral} rotate={-4} size={22}>{badge}</Sticker> : null}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', alignSelf: 'flex-start', fontSize: 28, fontWeight: 800, padding: '2px 10px', background: C.mark, color: C.ink }}>{oneLine(eventDateLine(e))}</div>
          <div
            style={{
              fontSize: titleSize,
              fontWeight: 800,
              letterSpacing: -titleSize * 0.04,
              lineHeight: 0.98,
              color: C.ink,
              display: 'block',
              lineClamp: 3,
              overflow: 'hidden',
              textDecoration: cancelled ? 'line-through' : 'none',
            }}
          >
            {e.title}
          </div>
          {where ? <div style={{ fontSize: 28, color: C.ink2, display: 'flex' }}>{oneLine(where.length > 60 ? where.slice(0, 59).trimEnd() + '…' : where)}</div> : null}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {price ? <Sticker bg={C.seaDeep} color={C.white} rotate={3} size={28}>{price}</Sticker> : <div style={{ display: 'flex' }} />}
          <Wave width={220} color={C.sun} />
        </div>
      </div>
    </div>,
  );
}
