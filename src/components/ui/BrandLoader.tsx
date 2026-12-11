/** Somer's loading mark: the logo's sun rises over its two waves while they roll. */
export function BrandLoader({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="brand-loader" role="status" aria-label={label}>
      <svg width="56" height="56" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <defs>
          <clipPath id="bl-sea">
            <rect x="0" y="0" width="32" height="19.2" />
          </clipPath>
          {/* Keep the rolling waves the same length as the logo's. */}
          <clipPath id="bl-w1">
            <rect x="3.5" y="19" width="25" height="5" />
          </clipPath>
          <clipPath id="bl-w2">
            <rect x="7.3" y="24" width="17.4" height="4" />
          </clipPath>
        </defs>
        <g clipPath="url(#bl-sea)">
          <path className="bl-sun" d="M7.5 18.5a8.5 8.5 0 0 1 17 0Z" fill="#d9733b" />
        </g>
        <g clipPath="url(#bl-w1)">
        <g className="bl-wave">
          <path d="M-10.7 22.6c1.9 0 1.9-1.3 3.8-1.3s1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3 1.9-1.3 3.8-1.3 1.9 1.3 3.8 1.3" stroke="#7aa3c8" strokeWidth="1.9" strokeLinecap="round" />
        </g>
        </g>
        <g clipPath="url(#bl-w2)">
        <g className="bl-wave bl-wave-2">
          <path d="M-6.9 26.6c1.9 0 1.9-1.2 3.8-1.2s1.9 1.2 3.8 1.2 1.9-1.2 3.8-1.2 1.9 1.2 3.8 1.2 1.9-1.2 3.8-1.2 1.9 1.2 3.8 1.2 1.9-1.2 3.8-1.2 1.9 1.2 3.8 1.2 1.9-1.2 3.8-1.2 1.9 1.2 3.8 1.2 1.9-1.2 3.8-1.2 1.9 1.2 3.8 1.2" stroke="#7aa3c8" strokeOpacity=".55" strokeWidth="1.9" strokeLinecap="round" />
        </g>
        </g>
      </svg>
    </div>
  );
}
