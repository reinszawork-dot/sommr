import { useId, type CSSProperties } from 'react';

/**
 * Somer's art kit: screen-printed summer drawings in the brand colours. Flat inks, a darker
 * misregistered "second pass" under each shape and slightly rough edges (the shared
 * `#somer-rough` filter from <ArtDefs>), like a beach-club poster pulled by hand.
 *
 * Objects only (flowers, palms, sun, waves, boards, a camper, a disco ball, a protea, a
 * kettle braai, Table Mountain). No people: the owner rejected drawn people and stages.
 * Every drawing is decorative and hidden from screen readers. Parts that move carry a
 * class (`art-sway`, `art-spin`, `art-bob`, `art-roll`) animated in globals.css only when
 * the visitor allows motion.
 */

export const INK = {
  teal: 'var(--color-sea-deep)',
  turq: 'var(--color-sea)',
  lemon: 'var(--color-lemon)',
  coral: 'var(--color-coral)',
  pink: 'var(--color-pink)',
  pinkDeep: 'var(--color-pink-deep)',
  cream: 'var(--color-cream)',
  ink: 'var(--color-ink)',
  jungle: 'var(--color-jungle)',
  jungleDeep: 'var(--color-jungle-deep)',
  brick: 'var(--color-brick)',
} as const;

type ArtProps = { className?: string; style?: CSSProperties; rough?: boolean };

const rough = (on?: boolean) => (on === false ? undefined : 'url(#somer-rough)');

/** Shared filters and patterns. Render once per page (the root layout does). */
export function ArtDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {/* Hand-cut edges: a little wobble on every outline. */}
        <filter id="somer-rough" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <pattern id="somer-dots" width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.3" fill="rgb(4 48 47 / 0.22)" />
        </pattern>
      </defs>
    </svg>
  );
}

/* ── geometry helpers ─────────────────────────────────────────────────────── */
type P = [number, number];
const f = (n: number) => Math.round(n * 10) / 10;
const quad = (s: P, c: P, e: P, t: number): P => [
  (1 - t) ** 2 * s[0] + 2 * (1 - t) * t * c[0] + t * t * e[0],
  (1 - t) ** 2 * s[1] + 2 * (1 - t) * t * c[1] + t * t * e[1],
];
const quadT = (s: P, c: P, e: P, t: number): P => [2 * (1 - t) * (c[0] - s[0]) + 2 * t * (e[0] - c[0]), 2 * (1 - t) * (c[1] - s[1]) + 2 * t * (e[1] - c[1])];
const norm = ([x, y]: P): P => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
const rot = ([x, y]: P, a: number): P => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/** A feathered palm frond along a curved midrib: drooping leaflets on both sides, as one path. */
export function frondPath(s: P, c: P, e: P, { n = 15, len = 26, angle = 0.95 }: { n?: number; len?: number; angle?: number } = {}): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const t = 0.06 + (i / (n - 1)) * 0.92;
    const p = quad(s, c, e, t);
    const tan = norm(quadT(s, c, e, t));
    const L = len * Math.pow(Math.sin(Math.PI * Math.min(0.2 + t * 0.9, 1)), 0.55) * (1 - 0.3 * t);
    for (const side of [1, -1]) {
      let dir = rot(tan, side * angle);
      dir = norm([dir[0], dir[1] + 0.55]); // leaflets hang under their own weight
      const w = len * 0.17;
      const b1: P = [p[0] - tan[0] * w, p[1] - tan[1] * w];
      const b2: P = [p[0] + tan[0] * w * 0.5, p[1] + tan[1] * w * 0.5];
      const tip: P = [p[0] + dir[0] * L, p[1] + dir[1] * L];
      const mid: P = [(b1[0] + tip[0]) / 2 + tan[0] * w * 0.6, (b1[1] + tip[1]) / 2 + tan[1] * w * 0.6];
      d += `M${f(b1[0])} ${f(b1[1])}Q${f(mid[0])} ${f(mid[1])} ${f(tip[0])} ${f(tip[1])}L${f(b2[0])} ${f(b2[1])}Z`;
    }
  }
  return d;
}

/** A filled ribbon between two offset copies of a quadratic curve (trunks, midribs). */
function ribbon(s: P, c: P, e: P, w0: number, w1: number, steps = 14): string {
  const left: P[] = [];
  const right: P[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = quad(s, c, e, t);
    const [tx, ty] = norm(quadT(s, c, e, t));
    const w = (w0 + (w1 - w0) * t) / 2;
    left.push([p[0] - ty * w, p[1] + tx * w]);
    right.push([p[0] + ty * w, p[1] - tx * w]);
  }
  const pts = [...left, ...right.reverse()];
  return 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
}

/* ── Palm tree ────────────────────────────────────────────────────────────── */
const CROWN: P = [118, 74];
const TRUNK = { s: [96, 236] as P, c: [92, 150] as P, e: CROWN };
const FRONDS_BACK: [P, P][] = [
  [[72, 40], [28, 72]],
  [[150, 26], [196, 48]],
  [[104, 22], [84, 6]],
];
const FRONDS_FRONT: [P, P][] = [
  [[70, 58], [14, 108]],
  [[92, 30], [44, 22]],
  [[140, 30], [170, 12]],
  [[170, 50], [222, 96]],
  [[150, 66], [176, 138]],
  [[94, 72], [70, 136]],
];
const PALM = {
  trunk: ribbon(TRUNK.s, TRUNK.c, TRUNK.e, 24, 12),
  rings: Array.from({ length: 9 }, (_, i) => {
    const t = 0.08 + i * 0.1;
    const p = quad(TRUNK.s, TRUNK.c, TRUNK.e, t);
    const w = (24 + (12 - 24) * t) / 2;
    return `M${f(p[0] - w)} ${f(p[1] - 2)}Q${f(p[0])} ${f(p[1] + 5)} ${f(p[0] + w)} ${f(p[1] - 2)}`;
  }).join(''),
  back: FRONDS_BACK.map(([c, e]) => frondPath(CROWN, c, e, { n: 16, len: 30 })).join(''),
  front: FRONDS_FRONT.map(([c, e]) => frondPath(CROWN, c, e, { n: 17, len: 36 })).join(''),
  ribs: FRONDS_FRONT.map(([c, e]) => ribbon(CROWN, c, e, 4, 1.2, 8)).join(''),
};

export function Palm({ className, style, leaf = INK.jungle, leafBack = INK.teal, trunk = INK.brick, nut = INK.lemon, sway = true, rough: r }: ArtProps & { leaf?: string; leafBack?: string; trunk?: string; nut?: string; sway?: boolean }) {
  return (
    <svg viewBox="0 0 236 240" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)}>
        <path d={PALM.trunk} fill={trunk} />
        <path d={PALM.rings} fill="none" stroke={INK.ink} strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
        <g className={sway ? 'art-sway' : undefined} style={{ transformOrigin: `${CROWN[0]}px ${CROWN[1]}px` }}>
          <path d={PALM.back} fill={leafBack} />
          <path d={PALM.front} fill={leaf} transform="translate(3 3)" opacity="0.35" />
          <path d={PALM.front} fill={leaf} />
          <path d={PALM.ribs} fill={leafBack} opacity="0.7" />
          <circle cx="112" cy="80" r="7.5" fill={nut} />
          <circle cx="124" cy="82" r="7" fill={nut} />
          <circle cx="118" cy="90" r="6.5" fill={nut} />
        </g>
      </g>
    </svg>
  );
}

/** A single frond, for framing corners (like a leaf poking into the poster). */
export function Frond({ className, style, fill = INK.jungle, rib = INK.teal, rough: r }: ArtProps & { fill?: string; rib?: string }) {
  return (
    <svg viewBox="0 0 220 220" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)}>
        <path d={frondPath([10, 210], [40, 40], [210, 20], { n: 20, len: 62, angle: 0.9 })} fill={fill} />
        <path d={ribbon([10, 210], [40, 40], [210, 20], 6, 1.5)} fill={rib} />
      </g>
    </svg>
  );
}

/* ── Hibiscus ─────────────────────────────────────────────────────────────── */
const PETAL = 'M100 100C78 86 56 62 60 38C62 22 76 13 88 19C94 10 108 10 113 19C125 12 140 22 140 38C143 62 122 86 100 100Z';
const VEINS = 'M100 96L84 36M100 96L100 24M100 96L116 36M100 96L72 48M100 96L128 48';

export function Hibiscus({ className, style, petal = INK.pink, deep = INK.pinkDeep, heart = INK.brick, pollen = INK.lemon, leaves = true, rough: r, turn = 0 }: ArtProps & { petal?: string; deep?: string; heart?: string; pollen?: string; leaves?: boolean; turn?: number }) {
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)} transform={`rotate(${turn} 100 100)`}>
        {leaves ? (
          <g>
            <path d="M104 116C134 118 172 140 194 182C156 178 122 158 104 116Z" fill={INK.jungle} />
            <path d="M104 116C134 118 172 140 194 182" fill="none" stroke={INK.jungleDeep} strokeWidth="2.5" />
            <path d="M92 112C70 132 40 140 8 132C30 108 62 102 92 112Z" fill={INK.jungleDeep} />
          </g>
        ) : null}
        {[0, 72, 144, 216, 288].map((a) => (
          <g key={a} transform={`rotate(${a + 8} 100 100)`}>
            <path d={PETAL} fill={deep} transform="translate(3 4)" />
            <path d={PETAL} fill={petal} />
            <path d={VEINS} fill="none" stroke={deep} strokeWidth="2" strokeLinecap="round" opacity="0.75" />
          </g>
        ))}
        <circle cx="100" cy="100" r="17" fill={heart} />
        <circle cx="100" cy="100" r="9" fill={deep} />
        <path d="M100 100C112 82 128 66 150 50" fill="none" stroke={pollen} strokeWidth="5.5" strokeLinecap="round" />
        {[
          [150, 50],
          [157, 41],
          [161, 52],
          [146, 41],
          [153, 58],
          [141, 52],
        ].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="4.2" fill={pollen} stroke={heart} strokeWidth="1.2" />
        ))}
      </g>
    </svg>
  );
}

/* ── Sun ──────────────────────────────────────────────────────────────────── */
const RAYS = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2;
  const long = i % 2 === 0;
  const r0 = 60;
  const r1 = long ? 96 : 82;
  const w = long ? 0.085 : 0.07;
  const pt = (r: number, da: number) => `${f(100 + Math.cos(a + da) * r)} ${f(100 + Math.sin(a + da) * r)}`;
  return `M${pt(r0, -w)}L${pt(r1, 0)}L${pt(r0, w)}Z`;
}).join('');

/** A retro sun: stencilled rays (they turn slowly) around a disc. `set` cuts sunset stripes through it. */
export function Sun({ className, style, disc = INK.lemon, rays = INK.lemon, stripe, spin = true, rough: r }: ArtProps & { disc?: string; rays?: string; stripe?: string; spin?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)}>
        <g className={spin ? 'art-spin' : undefined} style={{ transformOrigin: '100px 100px' }}>
          <path d={RAYS} fill={rays} />
        </g>
        {stripe ? (
          <>
            <clipPath id={`sun${id}`}>
              <circle cx="100" cy="100" r="50" />
            </clipPath>
            <circle cx="100" cy="100" r="50" fill={disc} />
            <g clipPath={`url(#sun${id})`} fill={stripe}>
              <rect x="40" y="112" width="120" height="6" />
              <rect x="40" y="126" width="120" height="8" />
              <rect x="40" y="142" width="120" height="11" />
            </g>
          </>
        ) : (
          <circle cx="100" cy="100" r="50" fill={disc} />
        )}
      </g>
    </svg>
  );
}

/* ── Surf wave ────────────────────────────────────────────────────────────── */
export function CurlWave({ className, style, body = INK.turq, deep = INK.teal, foam = INK.cream, rough: r }: ArtProps & { body?: string; deep?: string; foam?: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)}>
        <path d="M0 200L0 150C50 150 92 128 112 84C134 36 196 14 240 40C270 58 272 96 246 104C226 110 210 94 222 80C200 76 186 98 194 124C204 160 262 176 320 176L320 200Z" fill={deep} />
        <path d="M0 200L0 162C56 160 100 140 122 96C140 56 190 34 228 52C252 64 254 90 236 94C224 96 216 86 222 80C196 82 180 106 188 132C198 166 262 186 320 186L320 200Z" fill={body} />
        <path d="M150 74C172 48 210 40 236 58M128 112C136 90 150 72 172 62M196 132C206 156 240 170 280 176" fill="none" stroke={foam} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M238 40C256 30 276 36 284 52C272 46 262 48 254 56C262 44 252 38 238 40Z" fill={foam} />
        {[
          [262, 30, 4],
          [276, 24, 3],
          [290, 34, 3.5],
          [296, 50, 2.5],
        ].map(([x, y, s]) => (
          <circle key={`${x}`} cx={x} cy={y} r={s} fill={foam} />
        ))}
      </g>
    </svg>
  );
}

/** A band of scalloped waves for section edges; tile it with `preserveAspectRatio="none"` widths. */
export function WaveBand({ className, style, fill = INK.teal, crest = INK.turq, flip = false }: { className?: string; style?: CSSProperties; fill?: string; crest?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className={className} style={{ ...style, transform: flip ? 'scaleY(-1)' : undefined }} aria-hidden="true" focusable="false">
      <path className="art-roll" d="M0 40C90 8 180 8 270 32S450 72 540 44 720 6 810 28 990 70 1080 44 1260 8 1350 26 1440 54 1530 40V80H0Z" fill={crest} />
      <path d="M0 54C110 26 200 22 300 44S480 78 590 56 780 24 880 40 1060 76 1170 56 1350 24 1440 44V80H0Z" fill={fill} />
    </svg>
  );
}

/* ── Surfboard ────────────────────────────────────────────────────────────── */
export function Surfboard({ className, style, board = INK.pink, stripe = INK.lemon, rail = INK.cream, rough: r }: ArtProps & { board?: string; stripe?: string; rail?: string }) {
  const id = useId().replace(/:/g, '');
  const shape = 'M40 4C62 40 68 150 40 236C12 150 18 40 40 4Z';
  return (
    <svg viewBox="0 0 80 240" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)}>
        <clipPath id={`b${id}`}>
          <path d={shape} />
        </clipPath>
        <path d={shape} fill={INK.ink} transform="translate(4 4)" opacity="0.25" />
        <path d={shape} fill={board} />
        <g clipPath={`url(#b${id})`}>
          <rect x="0" y="96" width="80" height="16" fill={stripe} />
          <rect x="0" y="118" width="80" height="6" fill={rail} />
          <rect x="0" y="130" width="80" height="4" fill={stripe} />
        </g>
        <path d="M40 18L40 220" stroke={rail} strokeWidth="2" opacity="0.8" />
      </g>
    </svg>
  );
}

/* ── Camper van ───────────────────────────────────────────────────────────── */
export function Camper({ className, style, body = INK.turq, roof = INK.cream, belt = INK.coral, glass = INK.teal, boards = true, rough: r }: ArtProps & { body?: string; roof?: string; belt?: string; glass?: string; boards?: boolean }) {
  const id = useId().replace(/:/g, '');
  const shell = 'M26 156L26 92C26 62 46 50 78 50L272 50C288 50 296 60 296 76L296 156Z';
  return (
    <svg viewBox="0 0 320 210" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)}>
        <ellipse cx="164" cy="190" rx="140" ry="9" fill={INK.ink} opacity="0.18" />
        {boards ? (
          <g className="art-bob">
            <path d="M44 28C80 12 240 12 290 26C240 38 80 40 44 28Z" fill={INK.pink} />
            <path d="M150 17L150 37" stroke={INK.cream} strokeWidth="3" />
            <path d="M70 42C110 30 230 30 270 40C230 50 110 52 70 42Z" fill={INK.lemon} />
            <path d="M64 48L64 54M256 48L256 54M60 50L262 50" stroke={INK.ink} strokeWidth="3.5" strokeLinecap="round" />
          </g>
        ) : null}
        <clipPath id={`v${id}`}>
          <path d={shell} />
        </clipPath>
        <path d={shell} fill={body} />
        <g clipPath={`url(#v${id})`}>
          <rect x="0" y="0" width="320" height="104" fill={roof} />
          <rect x="0" y="104" width="320" height="9" fill={belt} />
          <path d="M26 100L296 100" stroke={INK.ink} strokeOpacity="0.25" strokeWidth="2" />
        </g>
        <path d={shell} fill="none" stroke={INK.ink} strokeWidth="3.5" />
        {/* windows */}
        <path d="M40 92L40 80C40 68 52 62 66 62L86 62L86 92Z" fill={glass} />
        {[96, 148, 200].map((x) => (
          <rect key={x} x={x} y="62" width="44" height="30" rx="7" fill={glass} />
        ))}
        <rect x="252" y="62" width="32" height="30" rx="7" fill={glass} />
        <path d="M48 70L58 66M104 70L116 66M156 70L168 66M208 70L220 66" stroke={INK.cream} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        <path d="M92 60L92 150M146 60L146 150" stroke={INK.ink} strokeOpacity="0.35" strokeWidth="2" />
        <rect x="132" y="120" width="10" height="4" rx="2" fill={INK.ink} />
        {/* a hibiscus decal */}
        <g transform="translate(212 128)">
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="0" cy="-7" rx="5" ry="7.5" fill={INK.pink} transform={`rotate(${a})`} />
          ))}
          <circle r="3.4" fill={INK.lemon} />
        </g>
        <circle cx="34" cy="122" r="7.5" fill={INK.lemon} stroke={INK.ink} strokeWidth="3" />
        <rect x="16" y="148" width="34" height="9" rx="4.5" fill={INK.ink} />
        <rect x="284" y="148" width="24" height="9" rx="4.5" fill={INK.ink} />
        {/* wheels */}
        {[86, 240].map((x) => (
          <g key={x}>
            <path d={`M${x - 31} 157A31 31 0 0 1 ${x + 31} 157Z`} fill={INK.ink} opacity="0.85" />
            <circle cx={x} cy="160" r="23" fill={INK.ink} />
            <circle cx={x} cy="160" r="12" fill={roof} />
            <circle cx={x} cy="160" r="4.5" fill={belt} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/* ── Disco ball ───────────────────────────────────────────────────────────── */
const DISCO_TILES = (() => {
  const tones = ['var(--color-pink)', 'var(--color-lemon)', 'var(--color-sea)', 'var(--color-cream)', 'var(--color-coral)', 'var(--color-cream)', 'var(--color-sea-deep)'];
  const out: { x: number; y: number; c: string; o: number }[] = [];
  let seed = 11;
  for (let y = 44; y < 168; y += 12)
    for (let x = 38; x < 164; x += 12) {
      seed = (seed * 9301 + 49297) % 233280;
      const d = Math.hypot(x + 6 - 82, y + 6 - 84) / 90; // light from the upper left
      out.push({ x, y, c: tones[seed % tones.length], o: Math.max(0.78, 1 - d * 0.3) });
    }
  return out;
})();

export function DiscoBall({ className, style, rough: r }: ArtProps) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)}>
        <path d="M100 0L100 42" stroke={INK.ink} strokeWidth="3" strokeDasharray="5 3" />
        <rect x="92" y="36" width="16" height="9" rx="2" fill={INK.ink} />
        <clipPath id={`d${id}`}>
          <circle cx="100" cy="106" r="62" />
        </clipPath>
        <circle cx="100" cy="106" r="62" fill={INK.ink} />
        <g clipPath={`url(#d${id})`}>
          {DISCO_TILES.map((t) => (
            <rect key={`${t.x}-${t.y}`} x={t.x + 0.8} y={t.y + 0.8} width="10.4" height="10.4" fill={t.c} opacity={t.o} />
          ))}
          <circle cx="140" cy="150" r="62" fill={INK.ink} opacity="0.16" />
        </g>
        <g className="art-twinkle" fill={INK.cream}>
          <path d="M60 64L64 76L76 80L64 84L60 96L56 84L44 80L56 76Z" />
          <path d="M168 40L170 47L177 49L170 51L168 58L166 51L159 49L166 47Z" fill={INK.lemon} />
        </g>
      </g>
    </svg>
  );
}

/* ── Protea (South Africa's national flower) ─────────────────────────────── */
const BRACT = 'M100 180C82 150 80 98 100 56C120 98 118 150 100 180Z';
const BRACT_FRONT = 'M100 182C86 164 84 134 100 108C116 134 114 164 100 182Z';
export function Protea({ className, style, outer = INK.pinkDeep, inner = INK.pink, dome = INK.cream, rough: r }: ArtProps & { outer?: string; inner?: string; dome?: string }) {
  return (
    <svg viewBox="0 0 200 210" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)}>
        <path d="M100 180C102 192 100 200 98 210" stroke={INK.jungleDeep} strokeWidth="7" strokeLinecap="round" />
        <path d="M100 196C80 186 58 190 42 206C64 208 84 206 100 196Z" fill={INK.jungle} />
        <path d="M100 200C118 188 140 190 156 204C136 208 116 208 100 200Z" fill={INK.jungleDeep} />
        {[-52, -38, -24, -10, 10, 24, 38, 52].map((a) => (
          <path key={a} d={BRACT} fill={outer} transform={`rotate(${a} 100 180)`} />
        ))}
        <path d="M58 136C56 84 144 84 142 136Z" fill={dome} />
        <path d="M70 128L68 112M82 122L80 104M94 118L94 98M106 118L107 98M118 122L120 104M130 128L132 112" stroke={INK.pink} strokeWidth="2.6" strokeLinecap="round" />
        {[-62, -40, -18, 0, 18, 40, 62].map((a) => (
          <path key={a} d={BRACT_FRONT} fill={a % 40 === 0 ? inner : outer} transform={`rotate(${a} 100 182)`} />
        ))}
      </g>
    </svg>
  );
}

/* ── Kettle braai ─────────────────────────────────────────────────────────── */
export function Braai({ className, style, bowl = INK.ink, flame = INK.coral, core = INK.lemon, rough: r }: ArtProps & { bowl?: string; flame?: string; core?: string }) {
  return (
    <svg viewBox="0 0 200 220" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)}>
        <path className="art-smoke" d="M92 64C80 50 100 40 90 24C84 14 92 6 98 2M112 60C122 48 106 38 116 26" fill="none" stroke={INK.ink} strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" />
        <g className="art-flicker" style={{ transformOrigin: '100px 118px' }}>
          <path d="M60 118C52 96 66 82 70 66C78 84 84 92 82 104C88 96 90 86 88 76C102 88 106 104 100 118Z" fill={flame} />
          <path d="M96 118C88 92 104 74 110 56C118 76 128 88 124 104C130 96 132 88 130 80C144 94 146 108 138 118Z" fill={flame} />
          <path d="M76 118C72 106 80 98 82 90C88 100 92 108 90 118ZM110 118C106 104 114 96 116 86C124 98 126 108 122 118Z" fill={core} />
        </g>
        <path d="M44 120L156 120" stroke={INK.ink} strokeWidth="4" strokeLinecap="round" />
        <path d="M54 116L54 124M78 116L78 124M100 116L100 124M122 116L122 124M146 116L146 124" stroke={INK.ink} strokeWidth="2.5" />
        <path d="M40 124A60 60 0 0 0 160 124Z" fill={bowl} />
        <path d="M58 140A44 44 0 0 0 96 176" fill="none" stroke={INK.cream} strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />
        <path d="M70 172L52 216M130 172L148 216M100 184L100 216" stroke={bowl} strokeWidth="6" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/* ── Table Mountain, with its tablecloth ──────────────────────────────────── */
export function TableMountain({ className, style, back = INK.teal, front = INK.turq, cloth = INK.cream, rough: r }: ArtProps & { back?: string; front?: string; cloth?: string }) {
  return (
    <svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMax meet" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter={rough(r)}>
        <path d="M0 150L0 100L20 84L40 58L52 44L64 52L78 46L92 41L290 39L300 46L316 70L330 88L340 80L350 62C356 48 368 46 374 58L386 80L400 92L400 150Z" fill={back} />
        <path d="M0 150L0 120L40 100L70 76L100 74L130 92L160 82L210 88L250 76L290 90L320 104L350 94L380 108L400 112L400 150Z" fill={front} />
        <path d="M110 52L118 96M150 50L154 90M196 48L198 88M240 50L236 90M272 50L262 92" stroke={INK.ink} strokeOpacity="0.25" strokeWidth="3" strokeLinecap="round" />
        <g className="art-drift">
          <path d="M84 44C96 30 118 36 124 40C134 28 160 30 166 40C178 30 206 32 212 40C226 30 252 32 258 40C270 32 292 34 298 44Z" fill={cloth} />
        </g>
      </g>
    </svg>
  );
}

/* ── Stamp: a round rubber stamp with words around the edge ───────────────── */
export function Stamp({ text, center, className, style, ink = INK.pinkDeep, paper = 'transparent', spin = false }: { text: string; center?: React.ReactNode; className?: string; style?: CSSProperties; ink?: string; paper?: string; spin?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 200 200" className={className} style={style} aria-hidden="true" focusable="false">
      <g filter="url(#somer-rough)">
        <circle cx="100" cy="100" r="94" fill={paper} stroke={ink} strokeWidth="6" />
        <circle cx="100" cy="100" r="62" fill="none" stroke={ink} strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
        <path id={`s${id}`} d="M100 100m-74 0a74 74 0 1 1 148 0a74 74 0 1 1-148 0" fill="none" />
        <g className={spin ? 'art-spin-slow' : undefined} style={{ transformOrigin: '100px 100px' }}>
          <text fill={ink} style={{ font: '400 22px var(--font-anton)' }}>
            <textPath href={`#s${id}`} textLength="452" lengthAdjust="spacing">
              {text}
            </textPath>
          </text>
        </g>
        {center ? (
          <g transform="translate(100 100)" fill={ink}>
            {center}
          </g>
        ) : null}
      </g>
    </svg>
  );
}

/** A four-point sparkle. */
export function Sparkle({ className, style, fill = INK.lemon }: { className?: string; style?: CSSProperties; fill?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={style} aria-hidden="true" focusable="false">
      <path d="M20 0C22 14 26 18 40 20C26 22 22 26 20 40C18 26 14 22 0 20C14 18 18 14 20 0Z" fill={fill} />
    </svg>
  );
}

/** A loose painted swash, for under a headline. */
export function Swash({ className, style, fill = INK.pink }: { className?: string; style?: CSSProperties; fill?: string }) {
  return (
    <svg viewBox="0 0 400 40" preserveAspectRatio="none" className={className} style={style} aria-hidden="true" focusable="false">
      <path className="art-swash" d="M6 24C80 10 200 4 394 8C300 14 210 18 150 24C220 22 300 24 360 28C260 36 120 38 10 34C40 30 70 28 90 26C60 26 30 26 6 24Z" fill={fill} filter="url(#somer-rough)" />
    </svg>
  );
}
