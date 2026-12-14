import { getMood } from '@/lib/moods';
import { PHOTOS } from '@/lib/photos';
import { inkOn } from '@/lib/colors';
import { formatDayNumber, formatMonthShort, formatWeekday, saMidnight } from '@/lib/time';
import { C, OG_SIZE, PHOTO, Sticker, Wave, Wordmark, localPhoto, ogImage, oneLine, siteCardImage } from '@/server/og';
import { getCategoryMap } from '@/server/services/categories';
import { getPlan } from '@/server/services/plans';

export const alt = 'A day plan on Somer';
export const size = OG_SIZE;
export const contentType = 'image/jpeg';

/** The WhatsApp preview for a shared day plan: the day, the name and the timed stops. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = await getPlan(id);
  if (!plan) return siteCardImage();
  const [cats, photo] = await Promise.all([
    getCategoryMap(),
    localPhoto(PHOTOS[getMood(plan.mood)?.photo ?? 'muizenberg-huts'].src.replace('/photos/', ''), PHOTO.width - 120, PHOTO.height),
  ]);
  const noon = plan.plan_date ? new Date(saMidnight(plan.plan_date).getTime() + 12 * 3_600_000) : null;
  const stops = plan.stops.slice(0, 5);
  const more = plan.stops.length - stops.length;
  const titleSize = plan.title.length > 40 ? 52 : 64;

  return ogImage(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: C.white, fontFamily: 'Schibsted Grotesk' }}>
      <div style={{ width: PHOTO.width - 120, height: 630, display: 'flex', position: 'relative', background: C.seaSoft }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
        {photo ? <img src={photo} width={PHOTO.width - 120} height={630} alt="" /> : null}
        {noon ? (
          <div
            style={{
              position: 'absolute',
              left: 40,
              bottom: 44,
              width: 150,
              height: 172,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: C.mark,
              borderRadius: 26,
              border: `3px solid ${C.ink}`,
              transform: 'rotate(-5deg)',
              color: C.ink,
            }}
          >
            <div style={{ fontSize: 24, fontWeight: 800 }}>{formatWeekday(noon).toUpperCase()}</div>
            <div style={{ fontSize: 86, fontWeight: 800, lineHeight: 0.95 }}>{formatDayNumber(noon)}</div>
            <div style={{ fontSize: 24, fontWeight: 800 }}>{formatMonthShort(noon).toUpperCase()}</div>
          </div>
        ) : null}
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '46px 54px 42px', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Wordmark size={30} />
          <Sticker bg={C.lemon} color={C.ink} rotate={3} size={22}>
            {`${plan.owner_name.split(' ')[0]}’s day plan`}
          </Sticker>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: titleSize, fontWeight: 800, letterSpacing: -titleSize * 0.04, lineHeight: 1, color: C.ink, display: 'block', lineClamp: 2, overflow: 'hidden' }}>
            {plan.title}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {stops.map((s, i) => {
              const color = cats.get(s.kind ?? '')?.color ?? '#9a9a94';
              return (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: 38, height: 38, borderRadius: 38, background: color, color: inkOn(color), border: `2.5px solid ${C.ink}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 800 }}>
                    {String(i + 1)}
                  </div>
                  {s.start_time ? <div style={{ display: 'flex', fontSize: 26, fontWeight: 800, background: C.mark, padding: '0 8px' }}>{s.start_time}</div> : null}
                  <div style={{ display: 'flex', fontSize: 28, fontWeight: 700, color: C.ink2 }}>{oneLine(s.title.length > 30 ? s.title.slice(0, 29).trimEnd() + '…' : s.title)}</div>
                </div>
              );
            })}
            {more > 0 ? <div style={{ display: 'flex', fontSize: 22, color: C.ink3, paddingLeft: 52 }}>{`+ ${more} more`}</div> : null}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', fontSize: 26, fontWeight: 800 }}>You in?</div>
          <Wave width={220} color={C.pink} />
        </div>
      </div>
    </div>,
  );
}
