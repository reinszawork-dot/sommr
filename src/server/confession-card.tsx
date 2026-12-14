import 'server-only';
import { ImageResponse } from 'next/og';
import { cardFontSize } from '@/lib/confessions';
import { Art, C, loadFonts, oneLine, Sticker, Wave, Wordmark } from './og';

/** Instagram portrait post size. */
export const CARD_SIZE = { width: 1080, height: 1350 };

/** An approved confession as a ready-to-post Instagram image (PNG). */
export async function confessionCard({ body, city, number }: { body: string; city: string | null; number: number | null }) {
  const size = cardFontSize(body.length);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: C.white, fontFamily: 'Schibsted Grotesk', padding: '72px 80px', position: 'relative' }}>
        <div style={{ position: 'absolute', right: 70, top: 60, width: 150, height: 150, borderRadius: 999, background: C.sun, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(12deg)' }}>
          <Art name="sun" size={100} color={C.ink} stroke={1.5} />
        </div>
        <Wordmark size={46} />
        <div style={{ display: 'flex', gap: 18, marginTop: 56, alignItems: 'center' }}>
          <Sticker bg={C.coral} color={C.white} rotate={-4} size={34}>#SomerConfessions</Sticker>
          {number ? <Sticker bg={C.seaDeep} color={C.white} rotate={3} size={34}>{`No. ${number}`}</Sticker> : null}
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontSize: 220, fontWeight: 800, lineHeight: 0.6, color: C.sun, height: 110, display: 'flex' }}>“</div>
          <div style={{ fontSize: size, fontWeight: 800, lineHeight: 1.15, letterSpacing: -size * 0.02, color: C.ink, display: 'flex', whiteSpace: 'pre-wrap' }}>{body}</div>
          {city ? (
            <div style={{ display: 'flex', marginTop: 40 }}>
              <Sticker bg={C.seaDeep} color={C.white} rotate={-3} size={30}>{`Somewhere in ${city}`}</Sticker>
            </div>
          ) : null}
        </div>
        <Wave width={920} color={C.sea} height={20} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12, marginTop: 28 }}>
          <div style={{ fontSize: 34, fontWeight: 400, color: C.ink2, display: 'flex' }}>{oneLine('Confess yours, anonymously')}</div>
          <div style={{ fontSize: 40, fontWeight: 800, color: C.ink, background: C.mark, padding: '4px 14px', display: 'flex' }}>{oneLine('mysomer.co.za/confess')}</div>
        </div>
      </div>
    ),
    { ...CARD_SIZE, fonts: await loadFonts() },
  );
}
