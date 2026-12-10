import { EVENT_CITIES } from '@/lib/cities';
import { listEvents } from '@/server/events/service';
import { Art, C, OG_SIZE, Sticker, Wave, Wordmark, localPhoto, ogImage, oneLine, siteCardImage } from '@/server/og';
import { weekendLabel } from '@/server/seo';

export const alt = 'What’s on this weekend on Somer';
export const size = OG_SIZE;
export const contentType = 'image/jpeg';

// Our own city photos; cities without one get the festival crowd.
const PHOTOS: Record<string, string> = { 'cape-town': 'cape-town.jpg', johannesburg: 'johannesburg.jpg', durban: 'durban-pier.jpg' };

/** The link-preview card for a city's weekend page: dates, city and how many things are on. */
export default async function Image({ params }: { params: Promise<{ city: string }> }) {
  const { city: slug } = await params;
  const city = EVENT_CITIES.find((c) => c.slug === slug);
  if (!city) return siteCardImage();
  const [events, photo] = await Promise.all([listEvents({ city: city.slug, when: 'weekend', limit: 300 }, null), localPhoto(PHOTOS[city.slug] ?? 'festival.jpg', 394, 594)]);
  const free = events.filter((e) => e.is_free).length;
  const titleSize = city.name.length > 12 ? 78 : 92;

  return ogImage(
    <div style={{ width: '100%', height: '100%', display: 'flex', background: C.white, fontFamily: 'Schibsted Grotesk' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '56px 60px' }}>
        <Wordmark size={36} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignSelf: 'flex-start', fontSize: 30, fontWeight: 800, padding: '2px 10px', background: C.mark, color: C.ink }}>{oneLine(`This weekend · ${weekendLabel()}`)}</div>
          <div style={{ fontSize: titleSize, fontWeight: 800, letterSpacing: -titleSize * 0.04, lineHeight: 0.95, color: C.ink, marginTop: 22, display: 'flex', flexWrap: 'wrap' }}>
            {`What’s on in ${city.name}`}
          </div>
          <div style={{ display: 'flex', marginTop: 18 }}>
            <Wave width={480} color={C.sun} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          {events.length ? <Sticker bg={C.coral} color={C.white} rotate={-4} size={28}>{`${events.length} ${events.length === 1 ? 'thing' : 'things'} to do`}</Sticker> : <Sticker bg={C.coral} color={C.white} rotate={-4} size={28}>Gigs & markets</Sticker>}
          {free ? <Sticker bg={C.leaf} color={C.ink} rotate={3} size={28}>{`${free} free`}</Sticker> : null}
        </div>
      </div>
      <div style={{ width: 430, height: 630, display: 'flex', position: 'relative', padding: 18 }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
          <img src={photo} width={394} height={594} alt="" style={{ borderRadius: 18, objectFit: 'cover' }} />
        ) : (
          <div style={{ width: 394, height: 594, borderRadius: 18, background: C.seaSoft, display: 'flex' }} />
        )}
        <div style={{ position: 'absolute', right: 24, top: 10, width: 112, height: 112, borderRadius: 999, background: C.lemon, border: `6px solid ${C.white}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(12deg)' }}>
          <Art name="sun" size={74} color={C.ink} stroke={1.5} />
        </div>
      </div>
    </div>,
  );
}
