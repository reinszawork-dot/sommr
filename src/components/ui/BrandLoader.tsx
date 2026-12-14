/** Somer's loading mark: the logo's sun rises over its waves while they roll. */
const WAVES = [
  { x: 18, y: 62, n: 4, color: '#1f5fb8' },
  { x: 26, y: 72, n: 3, color: '#2f7de1' },
  { x: 34, y: 82, n: 2, color: '#6fb4ff' },
];

export function BrandLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="brand-loader" role="status" aria-label={label}>
      <svg width="64" height="64" viewBox="0 0 100 100" fill="none" aria-hidden="true">
        <defs>
          <clipPath id="bl-sky">
            <rect width="100" height="52" />
          </clipPath>
          {/* Keep the rolling waves the same length as the logo's. */}
          {WAVES.map((w) => (
            <clipPath key={w.y} id={`bl-w${w.y}`}>
              <rect x={w.x - 1.7} y={w.y - 6} width={w.n * 16 + 3.4} height="12" />
            </clipPath>
          ))}
        </defs>
        <circle cx="50" cy="50" r="50" fill="#ffd6e5" />
        <g clipPath="url(#bl-sky)">
          <g className="bl-sun">
            <path d="M25.3 42.0L17.7 39.5M34.7 29.0L30.0 22.5M50.0 24.0L50.0 16.0M65.3 29.0L70.0 22.5M74.7 42.0L82.3 39.5" stroke="#ff6a00" strokeWidth="4" strokeLinecap="round" />
            <path d="M30 52a20 20 0 0 1 40 0v20H30Z" fill="#ff6a00" />
          </g>
        </g>
        {WAVES.map((w, i) => (
          <g key={w.y} clipPath={`url(#bl-w${w.y})`}>
            <path
              className={`bl-wave ${i === 1 ? 'bl-wave-2' : ''}`}
              d={`M${w.x - 32} ${w.y}${'q4-5 8 0t8 0'.repeat(w.n + 4)}`}
              stroke={w.color}
              strokeWidth="3.4"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
