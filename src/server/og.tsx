import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { safeFetchBytes } from './safe-fetch';
import { absoluteUrl } from './seo';

/**
 * Link-preview cards (1200×630, the size WhatsApp, Facebook, X and iMessage all
 * show large). Same look as the app: cream paper, charcoal ink, muted orange and
 * Instrument Serif headings.
 */
export const OG_SIZE = { width: 1200, height: 630 };
/** The photo panel on the left of an event card. */
export const PHOTO = { width: 520, height: 630 };

export const C = {
  cream: '#faf6ef',
  paper: '#fffdf9',
  sand: '#f4ede2',
  ink: '#1f1c18',
  ink2: '#48423a',
  ink3: '#6f675b',
  sun: '#d9733b',
  sunDeep: '#a44e27',
  sunSoft: '#f7e5d5',
  sea: '#7aa3c8',
  seaDeep: '#3d6c93',
  seaSoft: '#e5eef6',
};

/** Single-line text: Satori widens the first space in a Geist line, non-breaking spaces render evenly. */
export const oneLine = (text: string) => text.replace(/ /g, '\u00a0');

const fontDir = join(process.cwd(), 'src/assets/fonts');
let fonts: Promise<{ name: string; data: Buffer; weight: 400; style: 'normal' }[]> | null = null;

function loadFonts() {
  fonts ??= Promise.all([
    readFile(join(fontDir, 'InstrumentSerif-Regular.ttf')).then((data) => ({ name: 'Instrument Serif', data, weight: 400 as const, style: 'normal' as const })),
    readFile(join(fontDir, 'Geist-Regular.ttf')).then((data) => ({ name: 'Geist', data, weight: 400 as const, style: 'normal' as const })),
  ]);
  return fonts;
}

/**
 * Fetches an event photo for the card as a data URL. Photos come from organisers'
 * and ticketing sites, so they go through the SSRF guard. Returns null (and the
 * card shows its date panel) when the photo is slow, too big or in a format the
 * renderer can't read, so a broken photo never breaks the preview.
 */
export async function photoDataUrl(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const accept = 'image/avif,image/webp,image/jpeg,image/png;q=0.9,image/*;q=0.8';
    // Our own bundled photos (/photos/…) are fetched from this site; anything else is external.
    const { body, contentType } = url.startsWith('/')
      ? await fetch(absoluteUrl(url), { signal: AbortSignal.timeout(4000), headers: { Accept: accept } }).then(async (r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return { body: Buffer.from(await r.arrayBuffer()), contentType: r.headers.get('content-type') ?? '' };
        })
      : await safeFetchBytes(url, { accept, maxBytes: 5_000_000, timeoutMs: 4000 });
    if (!contentType.toLowerCase().startsWith('image/')) return null;
    // Crop to the card's photo panel here, so WebP/AVIF photos work and the renderer gets a small JPEG.
    const jpeg = await sharp(body, { failOn: 'error', limitInputPixels: 40_000_000 })
      .rotate()
      .resize(PHOTO.width, PHOTO.height, { fit: 'cover' })
      .jpeg({ quality: 85 })
      .toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
  } catch {
    return null;
  }
}

/**
 * Renders a card and re-encodes it as JPEG: a photo card is ~600 KB as PNG, and
 * WhatsApp quietly drops preview images much over 300 KB. As JPEG it is ~100 KB.
 */
export async function ogImage(node: React.ReactElement): Promise<Response> {
  const png = Buffer.from(await new ImageResponse(node, { ...OG_SIZE, fonts: await loadFonts() }).arrayBuffer());
  const jpeg = await sharp(png).flatten({ background: C.cream }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(jpeg.length),
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}

// The app icon (sun over the sea), drawn without its square background.
const MARK = `data:image/svg+xml;base64,${Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 10 24 18"><path d="M7.5 18.5a8.5 8.5 0 0 1 17 0Z" fill="#d9733b"/><path d="M4.5 22.6c1.9 0 1.9-1.3 3.8-1.3s1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3" stroke="#7aa3c8" stroke-width="1.9" stroke-linecap="round" fill="none"/><path d="M8.3 26.6c1.9 0 1.9-1.2 3.8-1.2s1.9 1.2 3.8 1.2 1.9-1.2 3.8-1.2 1.9 1.2 3.8 1.2" stroke="#7aa3c8" stroke-opacity=".55" stroke-width="1.9" stroke-linecap="round" fill="none"/></svg>',
).toString('base64')}`;

/** The Somer wordmark with its sun-over-the-sea mark. */
export function Wordmark({ size = 34, color = C.ink }: { size?: number; color?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.3 }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
      <img src={MARK} width={size * 1.33} height={size} alt="" />
      <div style={{ fontFamily: 'Instrument Serif', fontSize: size * 1.1, color, lineHeight: 1 }}>Somer</div>
    </div>
  );
}

/** The default link-preview card for any page without its own. */
export function SiteCard() {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '64px 72px',
        background: `linear-gradient(160deg, ${C.paper} 0%, ${C.cream} 55%, ${C.sunSoft} 100%)`,
        fontFamily: 'Geist',
      }}
    >
      <Wordmark size={44} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        <div style={{ fontFamily: 'Instrument Serif', fontSize: 104, lineHeight: 0.98, color: C.ink, display: 'flex', flexWrap: 'wrap' }}>
          Make this summer&nbsp;<span style={{ color: C.sunDeep }}>count.</span>
        </div>
        <div style={{ fontSize: 34, color: C.ink2, maxWidth: 900 }}>
          Events, places and summer challenges across South Africa.
        </div>
      </div>
      <div style={{ display: 'flex', gap: 14, fontSize: 24 }}>
        {['What’s on', 'Beaches & braais', 'Summer challenges'].map((t) => (
          <div key={t} style={{ display: 'flex', padding: '10px 22px', borderRadius: 999, background: C.paper, color: C.ink2, border: `1px solid ${C.sand}` }}>
            {t}
          </div>
        ))}
      </div>
    </div>
  );
}
