/**
 * Draws Somer's brand files from src/lib/brand.ts and writes them into the repo:
 *   src/app/icon.svg          favicon: the mark with no background (lighter colours in dark mode)
 *   src/app/apple-icon.png    iOS home-screen icon, 180×180, on cream (iOS turns see-through parts black)
 *   public/icon-512.png       Android home-screen icon, 512×512, no background
 *   public/art/palms.svg      the two palm silhouettes used on the sunset (ringed, curved trunks; drooping fronds)
 * Run with: npx tsx scripts/make-brand-art.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { BRAND, faviconSvg, homeIconSvg } from '../src/lib/brand';

const root = join(import.meta.dirname, '..');
const out = (p: string) => join(root, p);
const r = (n: number) => Math.round(n * 10) / 10;

/** A natural palm: curved, ringed trunk; arching fronds with drooping leaflets; coconuts. */
function palm(x: number, y: number, h: number, lean: number, col: string, seed = 1, spread = 1): string {
  // Trunk: quadratic curve from base to crown, bowed against the lean.
  const tx = x + lean, ty = y - h;
  const cx = x + lean * 0.05, cy = y - h * 0.55;
  const pt = (t: number) => [(1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * tx, (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t * t * ty];
  const tan = (t: number) => { const dx = 2 * (1 - t) * (cx - x) + 2 * t * (tx - cx); const dy = 2 * (1 - t) * (cy - y) + 2 * t * (ty - cy); const m = Math.hypot(dx, dy); return [dx / m, dy / m]; };
  const width = (t: number) => 12 - 5 * t; // half-width
  const parts: string[] = [];
  const N = Math.round(h / 11);
  for (let k = 0; k < N; k++) {
    const t0 = k / N, t1 = (k + 1) / N - 0.13 / N;
    const [x0, y0] = pt(t0), [x1, y1] = pt(t1);
    const [dx0, dy0] = tan(t0), [dx1, dy1] = tan(t1);
    const w0 = width(t0) * 0.96, w1 = width(t1) * 1.04;
    // normals
    const n0 = [-dy0, dx0], n1 = [-dy1, dx1];
    parts.push(`M${r(x0 + n0[0] * w0)} ${r(y0 + n0[1] * w0)}L${r(x1 + n1[0] * w1)} ${r(y1 + n1[1] * w1)}Q${r(x1 + dx1 * 2.5)} ${r(y1 + dy1 * 2.5)} ${r(x1 - n1[0] * w1)} ${r(y1 - n1[1] * w1)}L${r(x0 - n0[0] * w0)} ${r(y0 - n0[1] * w0)}Z`);
  }
  // Fronds.
  let s = seed;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const fronds: [number, number, number][] = [
    // angle (deg, 0 = right, -90 = up), length factor, droop
    [-175, 0.44, 1.15], [-150, 0.5, 1.0], [-122, 0.42, 1.0], [-108, 0.36, 1.5], [-72, 0.36, 1.5],
    [-56, 0.42, 1.0], [-28, 0.5, 1.0], [-4, 0.44, 1.15], [150, 0.3, 0.8], [30, 0.3, 0.8],
  ];
  const ribs: string[] = [];
  for (const [deg, lf, droop] of fronds) {
    const L = h * lf * spread * (0.92 + rnd() * 0.16);
    const a = (deg * Math.PI) / 180;
    const P = (t: number) => [tx + Math.cos(a) * L * t, ty + Math.sin(a) * L * t + droop * L * t * t];
    const T = (t: number) => { const [ax, ay] = P(t), [bx, by] = P(Math.min(1, t + 0.01)); const m = Math.hypot(bx - ax, by - ay) || 1; return [(bx - ax) / m, (by - ay) / m]; };
    let d = `M${r(tx)} ${r(ty)}`;
    for (let t = 0.1; t <= 1.001; t += 0.1) { const [px, py] = P(t); d += `L${r(px)} ${r(py)}`; }
    ribs.push(`<path d="${d}" stroke="${col}" stroke-width="${r(h * 0.011 + 1.5)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
    for (let t = 0.17; t < 0.99; t += 0.034) {
      const [px, py] = P(t);
      const [dx, dy] = T(t);
      const len = L * (0.05 + 0.2 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.8) * (t > 0.85 ? (1 - t) / 0.15 * 0.7 + 0.3 : 1);
      for (const side of [1, -1]) {
        // leaflet direction: tangent rotated ±55°, then pulled down by gravity
        const ang = side * 0.95;
        let lx = dx * Math.cos(ang) - dy * Math.sin(ang);
        let ly = dx * Math.sin(ang) + dy * Math.cos(ang);
        ly += 0.75; lx += dx * 0.5;
        const m = Math.hypot(lx, ly); lx /= m; ly /= m;
        const ex = px + lx * len, ey = py + ly * len;
        const bw = Math.max(1.1, len * 0.085);
        const nx = -ly * bw, ny = lx * bw;
        // slight downward curl at the tip
        const mx = px + lx * len * 0.55, my = py + ly * len * 0.55 + len * 0.06;
        parts.push(`M${r(px + nx * 0.6)} ${r(py + ny * 0.6)}Q${r(mx + nx)} ${r(my + ny)} ${r(ex)} ${r(ey)}Q${r(mx - nx)} ${r(my - ny)} ${r(px - nx * 0.6)} ${r(py - ny * 0.6)}Z`);
      }
    }
  }
  const nut = (dx: number, dy: number, rr: number) => `<circle cx="${r(tx + dx)}" cy="${r(ty + dy)}" r="${rr}" fill="${col}"/>`;
  const cr = h * 0.021 + 3;
  return `<path d="${parts.join('')}" fill="${col}"/>${ribs.join('')}<ellipse cx="${r(tx)}" cy="${r(ty + 2)}" rx="${r(cr * 1.5)}" ry="${r(cr)}" fill="${col}"/>${nut(-cr * 0.9, cr * 1.6, cr)}${nut(cr * 1.0, cr * 1.7, cr)}${nut(0, cr * 2.5, cr * 0.95)}`;
}

const palms = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 470 520" preserveAspectRatio="xMaxYMax meet">${palm(245, 520, 430, -50, BRAND.plum, 3)}${palm(335, 520, 320, 28, BRAND.plum, 7, 0.88)}</svg>`;

async function main() {
  mkdirSync(out('public/art'), { recursive: true });
  writeFileSync(out('public/art/palms.svg'), palms + '\n');
  writeFileSync(out('src/app/icon.svg'), faviconSvg() + '\n');
  // iOS needs a solid square (it rounds the corners itself); Android keeps the see-through background.
  await sharp(Buffer.from(homeIconSvg()), { density: 600 }).resize(180, 180).png().toFile(out('src/app/apple-icon.png'));
  await sharp(Buffer.from(homeIconSvg({ transparent: true })), { density: 1200 }).resize(512, 512).png().toFile(out('public/icon-512.png'));
  console.log('Brand art written.');
}

main();
