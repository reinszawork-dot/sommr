/**
 * Draws Somer's brand files from src/lib/brand.ts and writes them into the repo:
 *   src/app/icon.svg          favicon / app icon (plum tile)
 *   src/app/apple-icon.png    iOS home-screen icon, 180×180 (iOS rounds the corners itself)
 *   public/icon-512.png       Android home-screen icon, 512×512, safe for "maskable"
 *   public/art/palms.svg      the two palm silhouettes used on the sunset
 * Run with: npx tsx scripts/make-brand-art.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { BRAND, appIconSvg } from '../src/lib/brand';

const root = join(import.meta.dirname, '..');
const out = (p: string) => join(root, p);
const r = (n: number) => Math.round(n * 10) / 10;

/** A palm silhouette: tapered trunk, drooping fronds of leaflets, two coconuts. */
function palm(x: number, y: number, h: number, lean: number, col: string): string {
  const tx = x + lean;
  const ty = y - h;
  const parts: string[] = [];
  parts.push(`M${r(x - 11)} ${y}Q${r(x + lean * 0.2 - 8)} ${r(y - h * 0.55)} ${r(tx - 5)} ${r(ty)}L${r(tx + 5)} ${r(ty)}Q${r(x + lean * 0.2 + 10)} ${r(y - h * 0.55)} ${r(x + 11)} ${y}Z`);
  const angles = [-172, -148, -122, -96, -64, -36, -10, 14];
  angles.forEach((a, i) => {
    const len = h * (0.42 + (i % 3) * 0.05);
    const rad = (a * Math.PI) / 180;
    const ex = tx + Math.cos(rad) * len;
    const ey = ty + Math.sin(rad) * len * 0.5 + len * 0.5;
    const cx1 = tx + Math.cos(rad) * len * 0.55;
    const cy1 = ty + Math.sin(rad) * len * 0.55 - len * 0.12;
    const bez = (t: number) => [(1 - t) ** 2 * tx + 2 * (1 - t) * t * cx1 + t * t * ex, (1 - t) ** 2 * ty + 2 * (1 - t) * t * cy1 + t * t * ey];
    const n = 11;
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1);
      const [px, py] = bez(t);
      const [qx, qy] = bez(Math.min(1, t + 0.01));
      let dx = qx - px;
      let dy = qy - py;
      const m = Math.hypot(dx, dy) || 1;
      dx /= m;
      dy /= m;
      const L = len * 0.3 * Math.sin(Math.PI * (0.15 + t * 0.85)) + 8;
      for (const side of [1, -1]) {
        const ang = side * 0.95;
        let lx = dx * Math.cos(ang) - dy * Math.sin(ang);
        let ly = dx * Math.sin(ang) + dy * Math.cos(ang) + 0.55;
        const lm = Math.hypot(lx, ly);
        lx /= lm;
        ly /= lm;
        const nx = -ly * 4.5;
        const ny = lx * 4.5;
        parts.push(`M${r(px + nx)} ${r(py + ny)}Q${r(px + lx * L * 0.5 + nx * 1.4)} ${r(py + ly * L * 0.5 + ny * 1.4)} ${r(px + lx * L)} ${r(py + ly * L)}Q${r(px + lx * L * 0.5 - nx)} ${r(py + ly * L * 0.5 - ny)} ${r(px - nx)} ${r(py - ny)}Z`);
      }
    }
  });
  const fronds = angles.map((a, i) => {
    const len = h * (0.42 + (i % 3) * 0.05);
    const rad = (a * Math.PI) / 180;
    const ex = tx + Math.cos(rad) * len;
    const ey = ty + Math.sin(rad) * len * 0.5 + len * 0.5;
    const cx1 = tx + Math.cos(rad) * len * 0.55;
    const cy1 = ty + Math.sin(rad) * len * 0.55 - len * 0.12;
    return `<path d="M${r(tx)} ${r(ty)}Q${r(cx1)} ${r(cy1)} ${r(ex)} ${r(ey)}" stroke="${col}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  });
  return `<path d="${parts.join('')}" fill="${col}"/>${fronds.join('')}<circle cx="${r(tx - 7)}" cy="${r(ty + 10)}" r="7.5" fill="${col}"/><circle cx="${r(tx + 8)}" cy="${r(ty + 12)}" r="7.5" fill="${col}"/>`;
}

const palms = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 470 520" preserveAspectRatio="xMaxYMax meet">${palm(250, 520, 430, -70, BRAND.plum)}${palm(352, 520, 320, 34, BRAND.plum)}</svg>`;

async function main() {
  mkdirSync(out('public/art'), { recursive: true });
  writeFileSync(out('public/art/palms.svg'), palms + '\n');
  writeFileSync(out('src/app/icon.svg'), appIconSvg() + '\n');
  // Square, unrounded tiles: iOS and Android cut their own corners.
  const square = Buffer.from(appIconSvg({ rounded: false }));
  await sharp(square, { density: 600 }).resize(180, 180).png().toFile(out('src/app/apple-icon.png'));
  await sharp(square, { density: 1200 }).resize(512, 512).png().toFile(out('public/icon-512.png'));
  console.log('Brand art written.');
}

main();
