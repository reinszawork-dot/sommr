import { useId } from 'react';
import { BADGE } from '@/lib/brand';

/** Somer's mark (see src/lib/brand.ts): a pink striped sun over two waves. */
export function SunMark({ size = 34, className }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <mask id={id}>
        <rect width="100" height="100" fill="#fff" />
        {BADGE.stripes.map((y) => (
          <rect key={y} y={y} width="100" height="2.6" fill="#000" />
        ))}
      </mask>
      <g stroke={BADGE.pink} strokeLinecap="round" strokeWidth="6.6">
        <path d={BADGE.rays} />
        {BADGE.waves.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <path d={BADGE.disc} fill={BADGE.pink} mask={`url(#${id})`} />
    </svg>
  );
}

/** The badge with the wordmark painted beside it in brush capitals. */
export function Logo({ className = '', size = 'md' }: { className?: string; size?: 'md' | 'lg' }) {
  const lg = size === 'lg';
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <SunMark size={lg ? 44 : 34} />
      <span className={`display translate-y-[0.06em] -rotate-3 ${lg ? 'text-[2.1rem]' : 'text-[1.6rem]'} leading-none text-ink`}>Somer</span>
    </span>
  );
}
