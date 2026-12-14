import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { safeFetchBytes } from './safe-fetch';
import { markSvg } from '@/lib/brand';
import { absoluteUrl } from './seo';

/**
 * Link-preview cards (1200×630, the size WhatsApp, Facebook, X and iMessage all
 * show large). Same look as the app: a pink-to-orange sunset with a striped sun,
 * palms and water, cream headlines outlined in plum, and lemon stickers for dates.
 */
export const OG_SIZE = { width: 1200, height: 630 };
/** The photo panel on the left of an event card. */
export const PHOTO = { width: 520, height: 630 };

export const C = {
  white: '#fff6ec', // the cream page
  sand: '#ffeadb',
  line: '#f2d6c7',
  ink: '#3b0f2e',
  ink2: '#5a2148',
  ink3: '#8a4470',
  plum: '#6d1d55',
  berry: '#a8286e',
  pink: '#ff4f8f',
  pinkDeep: '#d61f69',
  pinkSoft: '#ffe1ec',
  sun: '#ff7a1a',
  sunDeep: '#b23f08',
  sunSoft: '#fff0c7',
  sea: '#ff4f8f',
  seaDeep: '#a8286e',
  seaSoft: '#ffe1ec',
  leaf: '#ffd23f',
  leafSoft: '#ffeadb',
  coral: '#ff6b6b',
  coralSoft: '#ffe2da',
  lemon: '#ffd23f',
  mark: '#ffd23f',
};

/** Date-block tones and their line drawings, as in the app (SummerArt). */
export const TONES = [
  { bg: C.pinkSoft, ink: C.pinkDeep, art: 'sun' },
  { bg: C.sunSoft, ink: C.sunDeep, art: 'umbrella' },
  { bg: C.coralSoft, ink: C.berry, art: 'lolly' },
  { bg: C.sand, ink: C.plum, art: 'palm' },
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

const svgUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

// The sunset mark with no background: 'light' for cream cards, 'dark' for the sunset.
const MARK = { light: svgUrl(markSvg('light')), dark: svgUrl(markSvg('dark')) };

/** The Somer wordmark: the sunset mark and SOMER in wide letters. */
export function Wordmark({ size = 34, color = C.plum, tone = 'light' }: { size?: number; color?: string; tone?: 'light' | 'dark' }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.3 }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
      <img src={MARK[tone]} width={size * 1.6} height={size * 1.6 * (23 / 26)} alt="" />
      <div style={{ fontSize: size * 0.72, fontWeight: 800, letterSpacing: size * 0.18, color, lineHeight: 1 }}>SOMER</div>
    </div>
  );
}

/** Headline style on the sunset: cream letters, plum outline, small plum offset shadow. */
export function sunsetTitle(fontSize: number): React.CSSProperties {
  return {
    fontSize,
    fontWeight: 800,
    letterSpacing: -fontSize * 0.035,
    lineHeight: 0.98,
    color: C.white,
    WebkitTextStroke: `${Math.max(3, Math.round(fontSize * 0.06))}px ${C.plum}`,
    textShadow: `${Math.round(fontSize * 0.05)}px ${Math.round(fontSize * 0.06)}px 0 ${C.plum}`,
  };
}

// The striped sun of the site's header sunset, lemon at the top through orange to pink.
const SUN = (() => {
  const bands: [number, number, string][] = [
    [0, 34, C.lemon],
    [37, 52, '#ffc23a'],
    [56, 67, '#ffa52e'],
    [72, 80, C.sun],
    [86, 92, '#ff6a4f'],
    [99, 103, C.coral],
  ];
  const w = (y: number) => Math.sqrt(Math.max(0, 3600 - (y - 60) ** 2));
  const f = (n: number) => n.toFixed(1);
  const paths = bands
    .map(([a, b, fill]) => `<path fill="${fill}" d="M${f(60 - w(a))} ${a}H${f(60 + w(a))}A60 60 0 0 1 ${f(60 + w(b))} ${b}H${f(60 - w(b))}A60 60 0 0 1 ${f(60 - w(a))} ${a}Z"/>`)
    .join('');
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 104">${paths}</svg>`);
})();

/** Water at the foot of the sunset: two cream wave lines over a pink-to-berry sea. */
const WATER = (() => {
  const wave = (y: number, x0: number, op: number) => {
    let d = `M${x0} ${y}`;
    for (let i = 0; i < 32; i++) d += ' c10 0 10-8 20-8s10 8 20 8';
    return `<path d="${d}" stroke="${C.white}" stroke-opacity="${op}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  };
  return svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 90" preserveAspectRatio="none"><defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2407f"/><stop offset="1" stop-color="${C.berry}"/></linearGradient></defs><rect width="1200" height="90" fill="url(#w)"/>${wave(26, -10, 0.55)}${wave(58, -30, 0.35)}</svg>`,
  );
})();

let palms: Promise<string> | null = null;
function loadPalms() {
  palms ??= readFile(join(process.cwd(), 'public/art/palms.svg'), 'utf8').then(svgUrl);
  return palms;
}

/**
 * The sunset scene behind a card: sky, sun, palms and water. Cards draw their own
 * content on top. `sunX` is the sun's centre from the left, in pixels.
 */
export async function SunsetBackdrop({ sunX = 860, palmsAt = 'right' as 'right' | 'none' } = {}) {
  const palmSrc = palmsAt === 'none' ? null : await loadPalms();
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1200, height: 630, display: 'flex', backgroundImage: 'linear-gradient(180deg, #ff4f8f 0%, #ff5a86 34%, #ff6b6b 58%, #ff8a3d 80%, #ffb547 100%)' }}>
      <div style={{ position: 'absolute', left: sunX - 230, top: 210, width: 460, height: 460, borderRadius: 999, backgroundImage: 'radial-gradient(circle, rgba(255,210,63,0.55), rgba(255,210,63,0) 62%)', display: 'flex' }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
      <img src={SUN} width={300} height={260} alt="" style={{ position: 'absolute', left: sunX - 150, top: 630 - 82 - 260 }} />
      {palmSrc ? (
        // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
        <img src={palmSrc} width={343} height={380} alt="" style={{ position: 'absolute', right: -24, bottom: 60 }} />
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser */}
      <img src={WATER} width={1200} height={90} alt="" style={{ position: 'absolute', left: 0, bottom: 0 }} />
    </div>
  );
}

/** The default link-preview card for any page without its own: the home page's sunset. */
export async function SiteCard({ photo }: { photo?: string | null }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', fontFamily: 'Schibsted Grotesk' }}>
      {await SunsetBackdrop({ sunX: 650, palmsAt: 'none' })}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '48px 56px 112px' }}>
        <Wordmark size={40} tone="dark" />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignSelf: 'flex-start', fontSize: 26, fontWeight: 800, padding: '6px 16px', borderRadius: 999, background: C.lemon, color: C.ink }}>
            {oneLine('Summer in South Africa')}
          </div>
          <div style={{ ...sunsetTitle(90), marginTop: 22, display: 'flex', flexWrap: 'wrap', maxWidth: 680 }}>Make this summer count.</div>
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <Sticker bg={C.white} color={C.plum} rotate={-4}>What’s on</Sticker>
          <Sticker bg={C.lemon} color={C.ink} rotate={3}>Beaches & braais</Sticker>
          <Sticker bg={C.plum} color={C.white} rotate={-2}>Challenges</Sticker>
        </div>
      </div>
      <div style={{ width: 400, height: 630, display: 'flex', position: 'relative', padding: '40px 40px 110px 0' }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
          <img src={photo} width={360} height={480} alt="" style={{ borderRadius: 24, objectFit: 'cover', border: `8px solid ${C.white}`, transform: 'rotate(3deg)' }} />
        ) : null}
        <div style={{ position: 'absolute', left: 6, bottom: 96, display: 'flex' }}>
          <Sticker bg={C.lemon} color={C.ink} rotate={-4} size={22}>Clifton, Cape Town</Sticker>
        </div>
      </div>
    </div>
  );
}

/** The site card with its photo, ready to send. */
export async function siteCardImage() {
  return ogImage(await SiteCard({ photo: await localPhoto('clifton-beach.jpg', 360, 480) }));
}
