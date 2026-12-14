import { BADGE } from '@/lib/brand';

/** Somer's badge (see src/lib/brand.ts). It carries its own pale pink circle, so it works on any background. */
export function SunMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="50" fill={BADGE.pink} />
      <path d={BADGE.rays} stroke={BADGE.sun} strokeWidth="4" strokeLinecap="round" />
      <path d={BADGE.disc} fill={BADGE.sun} />
      {BADGE.waves.map((w) => (
        <path key={w.d} d={w.d} stroke={w.stroke} strokeWidth="3.4" strokeLinecap="round" />
      ))}
    </svg>
  );
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <SunMark />
      <span className="text-[15px] font-semibold tracking-[0.22em] text-ink">SOMER</span>
    </span>
  );
}
