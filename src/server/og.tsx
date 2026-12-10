import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { safeFetchBytes } from './safe-fetch';
import { absoluteUrl } from './seo';

/**
 * Link-preview cards (1200×630, the size WhatsApp, Facebook, X and iMessage all
 * show large). Same look as the app: white page, bold black Schibsted Grotesk,
 * summer-coloured stickers, the logo's wave and a yellow highlight for dates.
 */
export const OG_SIZE = { width: 1200, height: 630 };
/** The photo panel on the left of an event card. */
export const PHOTO = { width: 520, height: 630 };

export const C = {
  white: '#ffffff',
  sand: '#f3f3f1',
  line: '#e6e6e2',
  ink: '#000000',
  ink2: '#262626',
  ink3: '#5e5e5e',
  sun: '#ff7a1a',
  sunSoft: '#fff1cc',
  sea: '#2f7de1',
  seaDeep: '#1f5fb8',
  seaSoft: '#e4f0ff',
  leaf: '#12a594',
  leafSoft: '#ddf5f1',
  coral: '#d63a3f',
  coralSoft: '#ffe4e4',
  lemon: '#ffd23f',
  mark: '#ffe14d',
};

/** Date-block tones and their line drawings, as in the app (SummerArt). */
export const TONES = [
  { bg: C.seaSoft, ink: C.seaDeep, art: 'sun' },
  { bg: C.sunSoft, ink: '#a86f00', art: 'umbrella' },
  { bg: C.coralSoft, ink: C.coral, art: 'lolly' },
  { bg: C.leafSoft, ink: '#0d7d70', art: 'palm' },
] as const;
export function toneFor(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return TONES[Math.abs(h) % TONES.length];
}

const ART: Record<string, string> = {
  sun: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  umbrella: '<path d="M3 11a9 9 0 0 1 18 0Z"/><path d="M12 2v1M12 11v8.5a1.5 1.5 0 0 1-3 0M8 11c0-4 1.8-7.5 4-8.5 2.2 1 4 4.5 4 8.5"/>',
  lolly: '<path d="M8 4.5a4 4 0 0 1 8 0V14a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 14Z"/><path d="M12 15.5V21M10.5 7.5v4"/>',
  palm: '<path d="M12 21c0-5 .5-9 1.5-12"/><path d="M13.5 9C11 6 7.5 5.5 4.5 7M13.5 9c1.5-3.5 4.5-5 8-4.5M13.5 9c3 0 5.5 1.5 7 4.5M13.5 9C10 9 7.5 11 6.5 14M13.5 9c-.5-3-2.5-5.5-5-6.5"/>',
};

/** A line drawing as an image for Satori. */
export function Art({ name, size, color, stroke = 1.3 }: { name: keyof typeof ART | string; size: number; color: string; stroke?: number }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${ART[name] ?? ART.sun}</svg>`;
  // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
  return <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`} width={size} height={size} alt="" />;
}

/** The logo's wave, repeated to the given width. */
export function Wave({ width, color = C.sea, height = 14 }: { width: number; color?: string; height?: number }) {
  const n = Math.ceil(width / 40);
  let d = 'M0 7';
  for (let i = 0; i < n; i++) d += ` c5 0 5-5 10-5s5 5 10 5 5-5 10-5 5 5 10 5`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n * 40} 14" preserveAspectRatio="none"><path d="${d}" stroke="${color}" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`;
  // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
  return <img src={`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`} width={width} height={height} alt="" />;
}

/** A tilted summer sticker. */
export function Sticker({ children, bg, color, rotate = -4, size = 24 }: { children: string; bg: string; color: string; rotate?: number; size?: number }) {
  return (
    <div style={{ display: 'flex', fontSize: size, fontWeight: 800, padding: `${size * 0.3}px ${size * 0.75}px`, borderRadius: 999, background: bg, color, transform: `rotate(${rotate}deg)` }}>
      {oneLine(children)}
    </div>
  );
}

/** Single-line text: Satori widens the first space in a Geist line, non-breaking spaces render evenly. */
export const oneLine = (text: string) => text.replace(/ /g, '\u00a0');

const fontDir = join(process.cwd(), 'src/assets/fonts');
let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 800; style: 'normal' }[]> | null = null;

export function loadFonts() {
  fonts ??= Promise.all([
    readFile(join(fontDir, 'SchibstedGrotesk-Regular.ttf')).then((data) => ({ name: 'Schibsted Grotesk', data, weight: 400 as const, style: 'normal' as const })),
    readFile(join(fontDir, 'SchibstedGrotesk-ExtraBold.ttf')).then((data) => ({ name: 'Schibsted Grotesk', data, weight: 800 as const, style: 'normal' as const })),
  ]);
  return fonts;
}

/** One of our own bundled photos (public/photos), cropped for a card. */
export async function localPhoto(file: string, width: number, height: number): Promise<string | null> {
  try {
    const jpeg = await sharp(join(process.cwd(), 'public/photos', file)).resize(width, height, { fit: 'cover' }).jpeg({ quality: 82 }).toBuffer();
    return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
  } catch {
    return null;
  }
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
  const jpeg = await sharp(png).flatten({ background: C.white }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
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
    <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.35 }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
      <img src={MARK} width={size * 1.33} height={size} alt="" />
      <div style={{ fontSize: size * 0.72, fontWeight: 800, letterSpacing: size * 0.16, color, lineHeight: 1 }}>SOMER</div>
    </div>
  );
}

/** The default link-preview card for any page without its own. */
export function SiteCard({ photo }: { photo?: string | null }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', background: C.white, fontFamily: 'Schibsted Grotesk' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '60px 64px' }}>
        <Wordmark size={40} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignSelf: 'flex-start', fontSize: 26, fontWeight: 800, padding: '4px 10px', background: C.leaf, color: C.ink }}>
            {oneLine('Summer in South Africa')}
          </div>
          <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -4, lineHeight: 0.95, color: C.ink, marginTop: 26, display: 'flex', flexWrap: 'wrap' }}>
            Make this summer count.
          </div>
          <div style={{ display: 'flex', marginTop: 18 }}>
            <Wave width={560} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <Sticker bg={C.coral} color={C.white} rotate={-4}>What’s on</Sticker>
          <Sticker bg={C.lemon} color={C.ink} rotate={3}>Beaches & braais</Sticker>
          <Sticker bg={C.seaDeep} color={C.white} rotate={-2}>Challenges</Sticker>
        </div>
      </div>
      <div style={{ width: 430, height: 630, display: 'flex', position: 'relative', padding: 18 }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
          <img src={photo} width={394} height={594} alt="" style={{ borderRadius: 18, objectFit: 'cover' }} />
        ) : (
          <div style={{ width: 394, height: 594, borderRadius: 18, background: C.seaSoft, display: 'flex' }} />
        )}
        <div style={{ position: 'absolute', left: 36, bottom: 40, display: 'flex' }}>
          <Sticker bg={C.lemon} color={C.ink} rotate={-4} size={22}>Clifton, Cape Town</Sticker>
        </div>
        <div style={{ position: 'absolute', right: 24, top: 10, width: 112, height: 112, borderRadius: 999, background: C.lemon, border: `6px solid ${C.white}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'rotate(12deg)' }}>
          <Art name="sun" size={74} color={C.ink} stroke={1.5} />
        </div>
      </div>
    </div>
  );
}

/** The site card with its photo, ready to send. */
export async function siteCardImage() {
  return ogImage(<SiteCard photo={await localPhoto('clifton-beach.jpg', 394, 594)} />);
}
