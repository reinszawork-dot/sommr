import type { ReactNode } from 'react';

/**
 * Letter swaps for poster headlines, like a beach festival flyer: a sun stands in for an O,
 * a palm for an I and a sketched wave for an M. Each glyph is drawn twice: an ink outline
 * layer (.go, shown only on outlined headlines) and the fill in the text colour.
 * Decorative: the heading keeps the real word for screen readers (see swapLetters).
 */
const RAYS = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  const p = (r: number) => `${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`;
  return `M${p(35)}L${p(47)}`;
}).join('');

const PALM_TRUNK = 'M40 100 C43 78 47 56 49 34 L63 34 C63 56 62 78 62 100Z';
const PALM_FRONDS = [
  'M56 32 C40 18 18 22 4 40 C20 32 38 32 56 36Z',
  'M56 32 C72 18 94 22 108 40 C92 32 74 32 56 36Z',
  'M56 32 C46 14 30 4 14 6 C30 12 42 22 54 36Z',
  'M56 32 C66 14 82 4 98 6 C82 12 70 22 58 36Z',
  'M56 32 C54 18 58 6 64 0 C62 12 60 22 58 34Z',
];
const WAVE = 'M10 92 C8 40 34 14 46 50 C52 68 58 70 64 50 C76 14 104 34 102 92';

export type GlyphKind = 'o' | 'i' | 'm';

export function PosterGlyph({ kind }: { kind: GlyphKind }) {
  if (kind === 'o') {
    return (
      <svg viewBox="0 0 100 100" className="glyph glyph-o" aria-hidden="true">
        <g className="go" strokeWidth="22" strokeLinecap="round">
          <circle cx="50" cy="50" r="27" />
          <path d={RAYS} />
        </g>
        <circle cx="50" cy="50" r="27" stroke="none" />
        <path d={RAYS} strokeWidth="11" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'i') {
    return (
      <svg viewBox="0 0 112 100" className="glyph" aria-hidden="true">
        <g className="go" strokeWidth="12" strokeLinejoin="round">
          <path d={PALM_TRUNK} />
          {PALM_FRONDS.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
        <g stroke="none">
          <path d={PALM_TRUNK} />
          {PALM_FRONDS.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 112 100" className="glyph" aria-hidden="true">
      <path className="go" d={WAVE} fill="none" strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" />
      <path d={WAVE} fill="none" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Swaps the first O, I and M of a headline (one of each at most, only inside words of four or more
 * letters and never a word's first letter, so every word still reads)
 * for drawings. `used` is shared across the words of one headline.
 */
export function swapLetters(word: string, used: Set<GlyphKind>): ReactNode {
  if (word.replace(/[^a-z]/gi, '').length < 4) return word;
  const out: ReactNode[] = [];
  let buf = '';
  for (let i = 0; i < word.length; i++) {
    const kind = word[i].toLowerCase() as GlyphKind;
    if (i > 0 && (kind === 'o' || kind === 'i' || kind === 'm') && !used.has(kind)) {
      used.add(kind);
      if (buf) out.push(buf);
      buf = '';
      out.push(<PosterGlyph key={i} kind={kind} />);
    } else {
      buf += word[i];
    }
  }
  if (buf) out.push(buf);
  if (out.length === 1 && typeof out[0] === 'string') return word;
  // The real word for screen readers; the drawn version is hidden from them.
  return (
    <>
      <span className="sr-only">{word}</span>
      <span aria-hidden="true">{out}</span>
    </>
  );
}
