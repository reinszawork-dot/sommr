/**
 * A `?next=` value is only followed when it is a path on this site — never
 * another origin (`//evil.example`, `/\evil.example`) — otherwise it falls back.
 */
export function safeNext(next: unknown, fallback = '/'): string {
  const n = typeof next === 'string' ? next : '';
  return n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') ? n : fallback;
}
