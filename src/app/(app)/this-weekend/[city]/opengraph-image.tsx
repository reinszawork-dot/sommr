import { EVENT_CITIES } from '@/lib/cities';
import { listEvents } from '@/server/events/service';
import { C, OG_SIZE, Sticker, SunsetBackdrop, Wordmark, localPhoto, ogImage, oneLine, siteCardImage, sunsetTitle } from '@/server/og';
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
  const [events, photo] = await Promise.all([listEvents({ city: city.slug, when: 'weekend', limit: 300 }, null), localPhoto(PHOTOS[city.slug] ?? 'festival.jpg', 360, 480)]);
  const free = events.filter((e) => e.is_free).length;
  const titleSize = city.name.length > 12 ? 74 : 86;

  return ogImage(
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Schibsted Grotesk' }}>
      {await SunsetBackdrop({ sunX: 650, palmsAt: 'none' })}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '48px 56px 112px' }}>
        <Wordmark size={36} tone="dark" />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignSelf: 'flex-start', fontSize: 28, fontWeight: 800, padding: '6px 16px', borderRadius: 999, background: C.lemon, color: C.ink }}>{oneLine(`This weekend · ${weekendLabel()}`)}</div>
          <div style={{ ...sunsetTitle(titleSize), marginTop: 22, display: 'flex', flexWrap: 'wrap', maxWidth: 700 }}>{`What’s on in ${city.name}`}</div>
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <Sticker bg={C.white} color={C.plum} rotate={-4} size={28}>{events.length ? `${events.length} ${events.length === 1 ? 'thing' : 'things'} to do` : 'Gigs & markets'}</Sticker>
          {free ? <Sticker bg={C.lemon} color={C.ink} rotate={3} size={28}>{`${free} free`}</Sticker> : null}
        </div>
      </div>
      <div style={{ width: 400, height: 630, display: 'flex', position: 'relative', padding: '40px 40px 110px 0' }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
          <img src={photo} width={360} height={480} alt="" style={{ borderRadius: 24, objectFit: 'cover', border: `8px solid ${C.white}`, transform: 'rotate(3deg)' }} />
        ) : null}
      </div>
    </div>,
  );
}
