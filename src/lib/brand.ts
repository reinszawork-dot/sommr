/**
 * Somer's badge: a neon orange sun with rays, setting over three blue waves that get lighter,
 * on a pale pink circle. Drawn once here (100×100 grid) so the header logo, the app icon, the
 * favicon and the link-preview cards are always the same drawing.
 */

export const BRAND = {
  cream: '#fff7ea',
  ink: '#04302f',
  plum: '#04302f',
  berry: '#a8286e',
  pink: '#ff7657',
  coral: '#ff6b6b',
  sun: '#ff7a1a',
  lemon: '#ffbd63',
} as const;

/**
 * The mark (Dec 2026, chosen by the owner): a pink striped sun with seven rays setting over two
 * waves, all in one pink. On cream it stands alone; app icons put it on a very dark plum.
 */
export const BADGE = {
  pink: '#ff4997',
  night: '#150013',
  rays: 'M21.0 49.2L10.4 46.4M27.7 36.9L19.5 29.6M37.8 29.6L33.3 19.5M50.0 27.0L50.0 16.0M62.2 29.6L66.7 19.5M72.3 36.9L80.5 29.6M79.0 49.2L89.6 46.4',
  /** The half sun, cut by two thin stripes (drawn as gaps in the background colour or masked). */
  disc: 'M24 59a26 26 0 0 1 52 0Z',
  stripes: [41.4, 49.8],
  waves: ['M8 67C15.0 64 15.0 64 22.0 67C29.0 70 29.0 70 36.0 67C43.0 64 43.0 64 50.0 67C57.0 70 57.0 70 64.0 67C71.0 64 71.0 64 78.0 67C85.0 70 85.0 70 92.0 67', 'M22 79C29.0 76 29.0 76 36.0 79C43.0 82 43.0 82 50.0 79C57.0 76 57.0 76 64.0 79C71.0 82 71.0 82 78.0 79'],
} as const;

/** The mark's drawing as SVG markup on a 100×100 grid, its stripes cut out with a mask. */
export function markSvgInner(id = 'somer-stripes'): string {
  const stripes = BADGE.stripes.map((y) => `<rect y="${y}" width="100" height="2.6" fill="#000"/>`).join('');
  return `<mask id="${id}"><rect width="100" height="100" fill="#fff"/>${stripes}</mask><g fill="none" stroke="${BADGE.pink}" stroke-linecap="round" stroke-width="6.6"><path d="${BADGE.rays}"/>${BADGE.waves.map((d) => `<path d="${d}"/>`).join('')}</g><path d="${BADGE.disc}" fill="${BADGE.pink}" mask="url(#${id})"/>`;
}

/**
 * The badge as an SVG file: favicon, link-preview cards and Android icon. `square` fills the
 * corners too, because iOS paints any see-through part of a home-screen icon black.
 */
export function badgeSvg({ square = false }: { square?: boolean } = {}): string {
  const bg = square ? `<rect width="100" height="100" fill="${BADGE.night}"/>` : `<circle cx="50" cy="50" r="50" fill="${BADGE.night}"/>`;
  // The mark sits a little smaller on the icon so the rays clear the circle.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${bg}<g transform="translate(12 10) scale(0.76)">${markSvgInner()}</g></svg>`;
}
