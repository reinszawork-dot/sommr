/**
 * Somer's sunset mark: a striped sun half set on the horizon, lemon at the top through
 * orange to pink, with rays fanning out above it and two lines of water below. No background. Drawn once here (32×32 grid) so the header
 * logo, the app icon, the favicon and the link-preview cards are always the same drawing.
 */

export const BRAND = {
  cream: '#fff6ec',
  ink: '#3b0f2e',
  plum: '#6d1d55',
  berry: '#a8286e',
  pink: '#ff4f8f',
  coral: '#ff6b6b',
  sun: '#ff7a1a',
  lemon: '#ffd23f',
  water: '#7aa3c8',
} as const;

const CX = 16;
const HORIZON = 19;
const R = 7;

/** One horizontal slice of the sun between y1 and y2, its sides following the circle. */
function slice(y1: number, y2: number): string {
  const w = (y: number) => Math.sqrt(Math.max(0, R * R - (y - HORIZON) ** 2));
  const f = (n: number) => Number(n.toFixed(2));
  const a = w(y1);
  const b = w(y2);
  return `M${f(CX - a)} ${y1}H${f(CX + a)}A${R} ${R} 0 0 1 ${f(CX + b)} ${y2}H${f(CX - b)}A${R} ${R} 0 0 1 ${f(CX - a)} ${y1}Z`;
}

/** The sun's bands, top to bottom; the gaps between them widen toward the horizon. */
export const SUN_BANDS: readonly { d: string; fill: string }[] = [
  { d: slice(HORIZON - R, 14.5), fill: BRAND.lemon },
  { d: slice(15.2, 16.9), fill: BRAND.sun },
  { d: slice(17.6, HORIZON), fill: BRAND.pink },
];

/** Seven rays fanning out above the horizon, long and short in turn. */
export const RAYS: readonly string[] = [22.5, 45, 67.5, 90, 112.5, 135, 157.5].map((deg, i) => {
  const a = (deg * Math.PI) / 180;
  const r1 = 8.9;
  const r2 = i % 2 ? 12.7 : 11.3;
  const f = (n: number) => Number(n.toFixed(2));
  return `M${f(CX + Math.cos(a) * r1)} ${f(HORIZON - Math.sin(a) * r1)}L${f(CX + Math.cos(a) * r2)} ${f(HORIZON - Math.sin(a) * r2)}`;
});
export const RAY_WIDTH = 1.9;

export const WAVES = {
  front: 'M4.5 22.6c1.9 0 1.9-1.3 3.8-1.3s1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3',
  back: 'M8.3 26.6c1.9 0 1.9-1.2 3.8-1.2s1.9 1.2 3.8 1.2 1.9-1.2 3.8-1.2 1.9 1.2 3.8 1.2',
};

/**
 * Colours of the rays and waves. 'light' is for cream or white backgrounds (orange rays,
 * plum and pink water); 'dark' is for plum or the sunset (lemon rays, cream and pink water).
 */
export function markColours(tone: 'light' | 'dark') {
  return tone === 'light'
    ? { rays: BRAND.sun, front: BRAND.plum, back: BRAND.pink }
    : { rays: BRAND.lemon, front: BRAND.cream, back: BRAND.pink };
}

/** The mark's inner drawing as SVG markup on the 32×32 grid (no <svg> wrapper), no background. */
export function markPaths(tone: 'light' | 'dark' = 'light'): string {
  const c = markColours(tone);
  return [
    `<path class="rays" d="${RAYS.join('')}" stroke="${c.rays}" stroke-width="${RAY_WIDTH}" stroke-linecap="round" fill="none"/>`,
    ...SUN_BANDS.map((b) => `<path d="${b.d}" fill="${b.fill}"/>`),
    `<path class="wave-front" d="${WAVES.front}" stroke="${c.front}" stroke-width="1.9" stroke-linecap="round" fill="none"/>`,
    `<path d="${WAVES.back}" stroke="${c.back}" stroke-width="1.9" stroke-linecap="round" fill="none"/>`,
  ].join('');
}

/** The mark alone on a transparent background, cropped to the drawing (link-preview cards). */
export function markSvg(tone: 'light' | 'dark' = 'light'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 5 26 23">${markPaths(tone)}</svg>`;
}

/**
 * The favicon (src/app/icon.svg): the mark with no background. Browsers in dark mode get
 * cream water and lemon rays so the mark still shows on a dark tab bar.
 */
export function faviconSvg(): string {
  const d = markColours('dark');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 4 26 26"><style>@media (prefers-color-scheme: dark){.rays{stroke:${d.rays}}.wave-front{stroke:${d.front}}}</style>${markPaths('light')}</svg>`;
}

/**
 * Home-screen icons (iOS and Android). iOS fills any see-through part of a home-screen icon
 * with black, so these sit on a plain cream square; `transparent` drops the square.
 */
export function homeIconSvg({ transparent = false }: { transparent?: boolean } = {}): string {
  const bg = transparent ? '' : `<rect width="32" height="32" fill="${BRAND.cream}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${bg}<g transform="translate(16 17) scale(1.02) translate(-16 -17)">${markPaths('light')}</g></svg>`;
}
