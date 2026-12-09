/**
 * Shared rules for Somer's first-party, cookie-free usage statistics
 * (used by the browser tracker and the /api/t collector).
 */
export const ANALYTICS_EVENTS = ['page_view', 'event_save', 'ticket_click', 'share', 'calendar_add', 'directions_click'] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

/** Events the browser may report. Saves are recorded on the server when they happen. */
export const CLIENT_EVENTS = ['page_view', 'ticket_click', 'share', 'calendar_add', 'directions_click'] as const;

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/** Only the path is kept: no query string (it can hold emails or tokens) and no fragment. */
export function cleanPath(input: string): string | null {
  if (typeof input !== 'string' || !input.startsWith('/') || input.startsWith('//')) return null;
  const path = input.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return path.slice(0, 200);
}

/** The event id in an /events/<id> path, if any. */
export function eventIdFromPath(path: string): string | null {
  const m = /^\/events\/([^/]+)$/.exec(path);
  return m && UUID.test(m[1]) && m[1].length === 36 ? m[1].toLowerCase() : null;
}

/** Paths that are not counted: the admin area and auth callbacks. */
export function isIgnoredPath(path: string): boolean {
  return path === '/admin' || path.startsWith('/admin/') || path.startsWith('/api/');
}

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|node-fetch|axios|go-http/i;

export function isBot(ua: string | null | undefined): boolean {
  return !ua || ua.length < 20 || BOT.test(ua);
}

export function deviceOf(ua: string): 'mobile' | 'tablet' | 'desktop' {
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/i.test(ua)) return 'tablet';
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) return 'mobile';
  return 'desktop';
}

/** The host of an external referrer (e.g. "instagram.com"), or null for direct visits and internal links. */
export function referrerHost(referrer: string | null | undefined, ownHost: string | null): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname.replace(/^(www|m|l|lm)\./, '').toLowerCase();
    const own = ownHost?.split(':')[0].replace(/^www\./, '').toLowerCase();
    if (!host || host === own || host === 'localhost') return null;
    return host.slice(0, 100);
  } catch {
    return null;
  }
}
