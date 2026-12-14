/**
 * Single-line summer drawings (sun, wave, umbrella, ice lolly, palm, sunglasses).
 * Inline SVG, no image requests; decorative only, so hidden from screen readers.
 */
const PATHS = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
    </>
  ),
  wave: <path d="M2 9c2.5 0 2.5-2.5 5-2.5S9.5 9 12 9s2.5-2.5 5-2.5S19.5 9 22 9M2 15c2.5 0 2.5-2.5 5-2.5s2.5 2.5 5 2.5 2.5-2.5 5-2.5 2.5 2.5 5 2.5" />,
  umbrella: (
    <>
      <path d="M3 11a9 9 0 0 1 18 0Z" />
      <path d="M12 2v1M12 11v8.5a1.5 1.5 0 0 1-3 0M8 11c0-4 1.8-7.5 4-8.5 2.2 1 4 4.5 4 8.5" />
    </>
  ),
  lolly: (
    <>
      <path d="M8 4.5a4 4 0 0 1 8 0V14a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 14Z" />
      <path d="M12 15.5V21M10.5 7.5v4" />
    </>
  ),
  palm: (
    <>
      <path d="M12 21c0-5 .5-9 1.5-12" />
      <path d="M13.5 9C11 6 7.5 5.5 4.5 7M13.5 9c1.5-3.5 4.5-5 8-4.5M13.5 9c3 0 5.5 1.5 7 4.5M13.5 9C10 9 7.5 11 6.5 14M13.5 9c-.5-3-2.5-5.5-5-6.5" />
    </>
  ),
  shades: (
    <>
      <circle cx="7" cy="13" r="3.6" />
      <circle cx="17" cy="13" r="3.6" />
      <path d="M10.6 12.4c.9-.6 1.9-.6 2.8 0M3.4 12 2 8.5M20.6 12 22 8.5" />
    </>
  ),
} as const;

export type SummerArtName = keyof typeof PATHS;

export function SummerArt({
  name,
  size = 44,
  stroke = 1.6,
  className = '',
}: {
  name: SummerArtName;
  size?: number;
  stroke?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}

/** The four date-block tones, each with its own drawing. Picked from the event id so a card always looks the same. */
export const SUMMER_TONES = [
  { bg: 'var(--color-pink-soft)', ink: 'var(--color-pink-deep)', art: 'sun' },
  { bg: 'var(--color-sun-soft)', ink: 'var(--color-sun-deep)', art: 'umbrella' },
  { bg: 'var(--color-coral-soft)', ink: 'var(--color-sea-deep)', art: 'lolly' },
  { bg: 'var(--color-sand)', ink: 'var(--color-plum)', art: 'palm' },
] as const satisfies readonly { bg: string; ink: string; art: SummerArtName }[];

export function summerTone(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return SUMMER_TONES[Math.abs(h) % SUMMER_TONES.length];
}
