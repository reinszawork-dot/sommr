import { BRAND } from '@/lib/brand';

/**
 * The picture behind a .sunset panel. Each menu page has its own drawing (public/art/scenes);
 * "mountain" and "palms" are the striped sun over the water with two palms, with or without
 * Table Mountain. Decorative only. Place it as the first child of an element with the .sunset
 * class; the panel's own content sits above it.
 */

// The sun's slices, top to bottom: lemon through orange to pink, gaps widening toward the water.
const BANDS: [number, number, string][] = [
  [0, 34, BRAND.lemon],
  [37, 52, '#ffc23a'],
  [56, 67, '#ffa52e'],
  [72, 80, BRAND.sun],
  [86, 92, '#ff6a4f'],
  [99, 103, BRAND.coral],
];

function sunSlice(y1: number, y2: number): string {
  // Circle of radius 60 centred at (60, 60); y measured from the top of the disc.
  const w = (y: number) => Math.sqrt(Math.max(0, 3600 - (y - 60) ** 2));
  const f = (n: number) => n.toFixed(1);
  const a = w(y1);
  const b = w(y2);
  return `M${f(60 - a)} ${y1}H${f(60 + a)}A60 60 0 0 1 ${f(60 + b)} ${y2}H${f(60 - b)}A60 60 0 0 1 ${f(60 - a)} ${y1}Z`;
}

const SUN_PATHS = BANDS.map(([y1, y2, fill]) => ({ d: sunSlice(y1, y2), fill }));

export type Scene = 'mountain' | 'palms' | 'festival' | 'road-trip' | 'surfer' | 'beach-huts' | 'penguins' | 'lighthouse';

export function SunsetScene({ scene = 'mountain' }: { scene?: Scene }) {
  if (scene !== 'mountain' && scene !== 'palms') {
    // Sized from the panel, not the screen, so the drawing keeps clear of the words beside it.
    return (
      <div className="pointer-events-none absolute inset-0 -z-10 @container" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG; next/image adds nothing here */}
        <img src={`/art/scenes/${scene}.svg`} alt="" width={1600} height={360} className="absolute inset-x-0 bottom-0 h-[min(100%,clamp(165px,28cqw,310px))] w-full object-cover object-right-bottom" />
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
      <div className="breathe absolute bottom-6 right-[4%] h-[min(78vw,420px)] w-[min(78vw,420px)] translate-x-[8%] translate-y-[30%] rounded-full bg-[radial-gradient(circle,rgb(255_210_63/0.55),rgb(255_210_63/0)_62%)] sm:right-[10%]" />
      <svg viewBox="0 0 120 104" className="absolute bottom-[52px] right-[14%] w-[clamp(132px,30vw,280px)] sm:right-[18%]">
        {SUN_PATHS.map((p) => (
          <path key={p.d} d={p.d} fill={p.fill} />
        ))}
      </svg>
      {scene === 'mountain' ? (
        // eslint-disable-next-line @next/next/no-img-element -- a small static SVG; next/image adds nothing here
        <img src="/art/table-mountain.svg" alt="" width={590} height={96} className="absolute bottom-[62px] right-0 h-auto w-[min(62%,640px)]" />
      ) : null}
      {/* eslint-disable-next-line @next/next/no-img-element -- a small static SVG; next/image adds nothing here */}
      <img src="/art/palms.svg" alt="" width={470} height={520} className="absolute -right-6 bottom-[60px] h-[clamp(150px,34vw,330px)] w-auto sm:-right-2" />
      <div className="sunset-water" />
    </div>
  );
}
