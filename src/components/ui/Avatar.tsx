const TONES = ['#d61f69', '#a8286e', '#6d1d55', '#b23f08', '#8a4470', '#c0365f'];

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  const tone = TONES[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-full font-semibold text-cream"
      style={{ width: size, height: size, background: tone, fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {initials || '☀'}
    </span>
  );
}
