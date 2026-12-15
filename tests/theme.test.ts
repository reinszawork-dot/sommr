import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrast } from '../src/lib/colors';

/** The sunset theme's colour tokens, read straight from globals.css so the test follows the real values. */
const css = readFileSync(join(__dirname, '../src/app/globals.css'), 'utf8');
function token(name: string): string {
  const m = new RegExp(`--color-${name}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!m) throw new Error(`No --color-${name} in globals.css`);
  return m[1];
}

// Text and background pairs the theme uses for words people read (WCAG AA: 4.5 for body text).
const PAIRS: [text: string, bg: string][] = [
  ['ink', 'cream'],
  ['ink-2', 'cream'],
  ['ink-3', 'cream'],
  ['ink-3', 'paper'],
  ['ink-3', 'sand'],
  ['sea-deep', 'cream'], // links
  ['sea-deep', 'paper'],
  ['sea-deep', 'sand'],
  ['sea-deep', 'sea-soft'],
  ['ink', 'sea-soft'],
  ['cream', 'sea-deep'],
  ['cream', 'pink-deep'], // primary buttons
  ['cream', 'berry'],
  ['cream', 'plum'],
  ['plum', 'cream'], // cream buttons
  ['ink', 'lemon'], // date blocks, free tags
  ['ink', 'sun'], // orange tags
  ['ink', 'pink'], // pink stickers
  ['ink', 'coral'], // the sunset's lower half
  ['ink', 'leaf'],
  ['sun-deep', 'cream'],
  ['sun-deep', 'sun-soft'],
  ['sea-deep', 'coral-soft'],
  ['danger', 'cream'],
  ['ink', 'sea'], // turquoise ticket stubs
  ['ink', 'sky'],
  ['brick', 'paper'], // small painted labels
  ['sea-ink', 'cream'], // link text
  ['sea-ink', 'paper'],
  // Festival redesign (Dec 2026): poster banners, tickets and the footer.
  ['cream', 'jungle-deep'], // dark green banners
  ['ink', 'paper'], // booking ticket
  ['brick', 'cream'], // eyebrows
  ['pink-deep', 'cream'], // the hero wordmark and script line
];

describe('sunset theme colours', () => {
  it.each(PAIRS)('%s on %s meets WCAG AA', (text, bg) => {
    expect(contrast(token(text), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  // Icons and drawings need 3:1 (WCAG 1.4.11).
  it.each([
    ['pink-deep', 'pink-soft'],
    ['pink-deep', 'coral-soft'],
    ['sun-deep', 'sun-soft'],
    ['plum', 'sand'],
  ])('%s icons on %s are visible', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(3);
  });

  // Big display words only (24px and up need 3:1, WCAG 1.4.3).
  it.each([['lemon', 'sea-deep']])('large %s headlines on %s are readable', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(3);
  });

  it('keeps bright pink decorative: cream text on it would fail', () => {
    expect(contrast(token('cream'), token('pink'))).toBeLessThan(4.5);
  });
});
