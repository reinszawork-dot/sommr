/**
 * Somer's badge: a neon orange sun with rays, setting over three blue waves that get lighter,
 * on a pale pink circle. Drawn once here (100×100 grid) so the header logo, the app icon, the
 * favicon and the link-preview cards are always the same drawing.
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

/** The badge's colours stay the same on every background. */
export const BADGE = {
  pink: '#ffd6e5',
  sun: '#ff6a00',
  rays: 'M25.3 42.0L17.7 39.5M34.7 29.0L30.0 22.5M50.0 24.0L50.0 16.0M65.3 29.0L70.0 22.5M74.7 42.0L82.3 39.5',
  disc: 'M30 52a20 20 0 0 1 40 0Z',
  waves: [
    { d: 'M18 62q4-5 8 0t8 0q4-5 8 0t8 0q4-5 8 0t8 0q4-5 8 0t8 0', stroke: '#1f5fb8' },
    { d: 'M26 72q4-5 8 0t8 0q4-5 8 0t8 0q4-5 8 0t8 0', stroke: '#2f7de1' },
    { d: 'M34 82q4-5 8 0t8 0q4-5 8 0t8 0', stroke: '#6fb4ff' },
  ],
} as const;

/**
 * The badge as an SVG file: favicon, link-preview cards and Android icon. `square` fills the
 * corners too, because iOS paints any see-through part of a home-screen icon black.
 */
export function badgeSvg({ square = false }: { square?: boolean } = {}): string {
  const bg = square ? `<rect width="100" height="100" fill="${BADGE.pink}"/>` : `<circle cx="50" cy="50" r="50" fill="${BADGE.pink}"/>`;
  const waves = BADGE.waves.map((w) => `<path d="${w.d}" fill="none" stroke="${w.stroke}" stroke-width="3.4" stroke-linecap="round"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${bg}<path d="${BADGE.rays}" stroke="${BADGE.sun}" stroke-width="4" stroke-linecap="round"/><path d="${BADGE.disc}" fill="${BADGE.sun}"/>${waves}</svg>`;
}
