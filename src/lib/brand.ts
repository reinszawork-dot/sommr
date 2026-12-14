/**
 * Somer's sunset mark: a striped sun half set on the horizon, lemon at the top through
 * orange to pink, over two lines of water. Drawn once here (32×32 grid) so the header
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
const R = 9;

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
  { d: slice(HORIZON - R, 13.9), fill: BRAND.lemon },
  { d: slice(14.6, 16.7), fill: BRAND.sun },
  { d: slice(17.6, HORIZON), fill: BRAND.pink },
];

export const WAVES = {
  front: 'M4.5 22.6c1.9 0 1.9-1.3 3.8-1.3s1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3',
  back: 'M8.3 26.6c1.9 0 1.9-1.2 3.8-1.2s1.9 1.2 3.8 1.2 1.9-1.2 3.8-1.2 1.9 1.2 3.8 1.2',
};

/** Wave colours: plum and pink on light backgrounds, cream and pink on plum or the sunset. */
export function waveColours(tone: 'light' | 'dark') {
  return tone === 'light' ? { front: BRAND.plum, back: BRAND.pink } : { front: BRAND.cream, back: BRAND.pink };
}

/** The mark's inner drawing as SVG markup on the 32×32 grid (no <svg> wrapper). */
export function markPaths(tone: 'light' | 'dark' = 'light'): string {
  const w = waveColours(tone);
  return [
    ...SUN_BANDS.map((b) => `<path d="${b.d}" fill="${b.fill}"/>`),
    `<path d="${WAVES.front}" stroke="${w.front}" stroke-width="1.9" stroke-linecap="round" fill="none"/>`,
    `<path d="${WAVES.back}" stroke="${w.back}" stroke-width="1.9" stroke-linecap="round" fill="none"/>`,
  ].join('');
}

/** The mark alone, cropped to the drawing (for link-preview cards). */
export function markSvg(tone: 'light' | 'dark' = 'light'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 9 24 19">${markPaths(tone)}</svg>`;
}

/** The app icon: the mark on a plum tile. Also the favicon (src/app/icon.svg). */
export function appIconSvg({ rounded = true }: { rounded?: boolean } = {}): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32"${rounded ? ' rx="7"' : ''} fill="${BRAND.plum}"/><g transform="translate(16 17) scale(1.12) translate(-16 -17.5)">${markPaths('dark')}</g></svg>`;
}
