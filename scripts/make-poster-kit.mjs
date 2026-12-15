// Draws Somer's festival poster kit into public/art/kit: the background pattern, the tribal band,
// palms (separate files so they can sway), lanterns and one centrepiece per menu page.
// Run: node scripts/make-poster-kit.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = new URL('../public/art/kit/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const save = (name, body) => writeFileSync(new URL(name, OUT), body);

// Tropicana navy: the ink for outlines, silhouettes and the pattern.
const INK = '#04302f';
const PINK = '#ff4d8d';
const PINK_DEEP = '#d61f69';
const ORANGE = '#ff6f61';
const LEMON = '#ffc857';
const TEAL = '#3dbca8';
const CREAM = '#fff7ea';
const f = (n) => Math.round(n * 10) / 10;
let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/* ── Background pattern: tiny coconuts, palms, waves, suns, hibiscus and tribal marks ── */
const icon = {
  coconut: (x, y) => `<circle cx="${x}" cy="${y}" r="11"/><circle cx="${x}" cy="${y}" r="6"/><circle cx="${x - 2}" cy="${y - 2}" r="1" fill="currentColor"/><circle cx="${x + 2}" cy="${y - 2}" r="1" fill="currentColor"/><circle cx="${x}" cy="${y + 2}" r="1" fill="currentColor"/>`,
  palm: (x, y) => `<path d="M${x} ${y + 18}C${x + 1} ${y + 8} ${x + 2} ${y} ${x + 3} ${y - 8}M${x + 3} ${y - 8}C${x - 4} ${y - 14} ${x - 12} ${y - 12} ${x - 16} ${y - 6}M${x + 3} ${y - 8}C${x + 10} ${y - 14} ${x + 18} ${y - 12} ${x + 21} ${y - 6}M${x + 3} ${y - 8}C${x} ${y - 16} ${x - 6} ${y - 20} ${x - 11} ${y - 19}M${x + 3} ${y - 8}C${x + 7} ${y - 16} ${x + 13} ${y - 20} ${x + 18} ${y - 19}"/>`,
  wave: (x, y) => `<path d="M${x - 16} ${y}c4 0 4-5 8-5s4 5 8 5 4-5 8-5 4 5 8 5M${x - 16} ${y + 7}c4 0 4-5 8-5s4 5 8 5 4-5 8-5 4 5 8 5"/>`,
  sun: (x, y) => `<circle cx="${x}" cy="${y}" r="6"/>${Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return `<path d="M${f(x + Math.cos(a) * 10)} ${f(y + Math.sin(a) * 10)}L${f(x + Math.cos(a) * 15)} ${f(y + Math.sin(a) * 15)}"/>`;
  }).join('')}`,
  hibiscus: (x, y) => `${Array.from({ length: 5 }, (_, i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    return `<circle cx="${f(x + Math.cos(a) * 7)}" cy="${f(y + Math.sin(a) * 7)}" r="5.5"/>`;
  }).join('')}<circle cx="${x}" cy="${y}" r="1.6" fill="currentColor"/>`,
  star: (x, y) => `<path d="${Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 5 : 13;
    return `${i ? 'L' : 'M'}${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)}`;
  }).join('')}Z" stroke-linejoin="round"/>`,
  chevrons: (x, y) => `<path d="M${x - 22} ${y + 4}l6-8 6 8 6-8 6 8 6-8 6 8 6-8"/><circle cx="${x - 13}" cy="${y + 11}" r="1.4" fill="currentColor"/><circle cx="${x}" cy="${y + 11}" r="1.4" fill="currentColor"/><circle cx="${x + 13}" cy="${y + 11}" r="1.4" fill="currentColor"/>`,
  diamonds: (x, y) => `<path d="M${x - 18} ${y}l6-6 6 6-6 6zM${x - 3} ${y}l6-6 6 6-6 6zM${x + 12} ${y}l6-6 6 6-6 6z"/>`,
};
const placements = [
  ['palm', 40, 46, -8], ['wave', 150, 30, 0], ['coconut', 250, 60, 0], ['chevrons', 340, 34, 0],
  ['sun', 90, 140, 0], ['hibiscus', 200, 150, 0], ['star', 300, 132, 12], ['diamonds', 30, 220, 0],
  ['wave', 360, 210, 0], ['palm', 250, 240, 6], ['coconut', 130, 250, 0], ['chevrons', 60, 320, 0],
  ['star', 180, 330, -10], ['sun', 310, 320, 0], ['hibiscus', 380, 120, 0], ['diamonds', 260, 380, 0],
];
const tile = 400;
save(
  'pattern.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" width="${tile}" height="${tile}" viewBox="0 0 ${tile} ${tile}" color="${INK}"><g fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity=".1">${placements
    .map(([k, x, y, r]) => `<g transform="rotate(${r} ${x} ${y})">${icon[k](x, y)}</g>`)
    .join('')}</g></svg>`,
);

/* ── Summer band: a repeating row of small sun, palm, coconut, wave and surfboard in the palette ── */
{
  const TEAL_GREEN = '#006d6f';
  const sun = (x, y) => `<circle cx="${x}" cy="${y}" r="6.5" fill="${LEMON}"/><g stroke="${LEMON}" stroke-width="2.4" stroke-linecap="round">${Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return `<path d="M${f(x + Math.cos(a) * 9.5)} ${f(y + Math.sin(a) * 9.5)}L${f(x + Math.cos(a) * 13)} ${f(y + Math.sin(a) * 13)}"/>`;
  }).join('')}</g>`;
  const palm = (x, y) => `<path d="M${x - 1} ${y + 15}C${x} ${y + 6} ${x + 1} ${y - 1} ${x + 3} ${y - 7}" stroke="${TEAL_GREEN}" stroke-width="3" fill="none" stroke-linecap="round"/>
<g fill="${TEAL_GREEN}"><path d="M${x + 3} ${y - 7}C${x - 3} ${y - 14} ${x - 11} ${y - 13} ${x - 14} ${y - 6}C${x - 8} ${y - 9} ${x - 3} ${y - 8} ${x + 3} ${y - 6}Z"/><path d="M${x + 3} ${y - 7}C${x + 9} ${y - 14} ${x + 17} ${y - 13} ${x + 20} ${y - 6}C${x + 14} ${y - 9} ${x + 9} ${y - 8} ${x + 3} ${y - 6}Z"/><path d="M${x + 3} ${y - 7}C${x} ${y - 15} ${x - 5} ${y - 18} ${x - 10} ${y - 17}C${x - 5} ${y - 14} ${x - 1} ${y - 11} ${x + 2} ${y - 6}Z"/><path d="M${x + 3} ${y - 7}C${x + 7} ${y - 15} ${x + 12} ${y - 18} ${x + 16} ${y - 17}C${x + 12} ${y - 13} ${x + 8} ${y - 10} ${x + 4} ${y - 6}Z"/></g><circle cx="${x + 1}" cy="${y - 4}" r="2.2" fill="${ORANGE}"/><circle cx="${x + 5}" cy="${y - 4}" r="2.2" fill="${ORANGE}"/>`;
  const coconut = (x, y) => `<circle cx="${x}" cy="${y + 2}" r="9" fill="${ORANGE}"/><circle cx="${x}" cy="${y + 2}" r="5" fill="${CREAM}"/><circle cx="${x - 2}" cy="${y}" r="1.3" fill="${INK}"/><circle cx="${x + 2}" cy="${y}" r="1.3" fill="${INK}"/><circle cx="${x}" cy="${y + 4}" r="1.3" fill="${INK}"/>`;
  const wave = (x, y) => `<g fill="none" stroke="${TEAL}" stroke-width="3" stroke-linecap="round"><path d="M${x - 14} ${y - 3}c3.5 0 3.5-5 7-5s3.5 5 7 5 3.5-5 7-5 3.5 5 7 5"/><path d="M${x - 14} ${y + 5}c3.5 0 3.5-5 7-5s3.5 5 7 5 3.5-5 7-5 3.5 5 7 5"/></g>`;
  const board = (x, y) => `<g transform="rotate(-35 ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="5.5" ry="15" fill="${PINK}"/><path d="M${x} ${y - 15}V${y + 15}" stroke="${TEAL}" stroke-width="2"/><path d="M${x} ${y + 10}l-3 5h6z" fill="${TEAL}"/></g>`;
  const W = 230;
  const y = 20;
  save(
    'tribal.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="40" viewBox="0 0 ${W} 40"><rect width="${W}" height="40" fill="${CREAM}"/>${sun(22, y)}${palm(64, y + 3)}${coconut(108, y - 2)}${wave(150, y)}${board(200, y)}</svg>`,
  );
}

// Tribal marks to sit inside headline letters (white lines over the gradient), like the Tidal Rave lettering.
save(
  'letter-marks.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="#fff6ec" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity=".75">
<path d="M6 22l7-8 7 8 7-8 7 8 7-8 7 8"/><circle cx="84" cy="16" r="2.4" fill="#fff6ec"/><circle cx="96" cy="16" r="2.4" fill="#fff6ec"/><circle cx="108" cy="16" r="2.4" fill="#fff6ec"/>
<path d="M70 52c5 0 5-5 10-5s5 5 10 5 5-5 10-5 5 5 10 5"/><path d="M10 70l10 10M20 70l-10 10"/><path d="M30 92l8-8 8 8 8-8"/><path d="M80 96h28M80 104h20"/></svg>`,
);

console.log('poster kit drawn');
