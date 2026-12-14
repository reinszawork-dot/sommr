/** The logo badge: an orange sun over waves that get lighter, on pale pink. */
export function SunMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <circle cx="50" cy="50" r="50" fill="#ffd6e5" />
      <path d="M25.3 42.0L17.7 39.5M34.7 29.0L30.0 22.5M50.0 24.0L50.0 16.0M65.3 29.0L70.0 22.5M74.7 42.0L82.3 39.5" stroke="#ff6a00" strokeWidth="4" strokeLinecap="round" />
      <path d="M30 52a20 20 0 0 1 40 0Z" fill="#ff6a00" />
      <path d="M18 62q4-5 8 0t8 0q4-5 8 0t8 0q4-5 8 0t8 0q4-5 8 0t8 0" fill="none" stroke="#1f5fb8" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M26 72q4-5 8 0t8 0q4-5 8 0t8 0q4-5 8 0t8 0" fill="none" stroke="#2f7de1" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M34 82q4-5 8 0t8 0q4-5 8 0t8 0" fill="none" stroke="#6fb4ff" strokeWidth="3.4" strokeLinecap="round" />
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
