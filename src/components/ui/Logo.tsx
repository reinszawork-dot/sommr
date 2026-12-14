import { RAYS, RAY_WIDTH, SUN_BANDS, WAVES, markColours } from '@/lib/brand';

/** Somer's sunset mark (see src/lib/brand.ts), no background. Use tone="dark" on plum or on the sunset. */
export function SunMark({ size = 28, className, tone = 'light' }: { size?: number; className?: string; tone?: 'light' | 'dark' }) {
  const c = markColours(tone);
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d={RAYS.join('')} stroke={c.rays} strokeWidth={RAY_WIDTH} strokeLinecap="round" />
      {SUN_BANDS.map((b) => (
        <path key={b.d} d={b.d} fill={b.fill} />
      ))}
      <path d={WAVES.front} stroke={c.front} strokeWidth="1.9" strokeLinecap="round" />
      <path d={WAVES.back} stroke={c.back} strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className = '', tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <SunMark size={34} tone={tone} />
      <span className={`text-[15px] font-extrabold tracking-[0.24em] ${tone === 'light' ? 'text-plum' : 'text-cream'}`}>SOMER</span>
    </span>
  );
}
