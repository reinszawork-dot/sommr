import { apiError, apiRateLimit, apiViewer, json, num } from '@/server/api';
import { roadLeg } from '@/server/routing';

const inSa = (lat: number | null, lng: number | null) => lat != null && lng != null && lat < -20 && lat > -36 && lng > 15 && lng < 34;

/**
 * GET /api/route-leg?from=lat,lng&to=lat,lng
 * The road between two plan stops, for the line on the map and the travel time.
 * Public, because shared plans are. The same for everyone, so the CDN keeps it.
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const [a, b] = ['from', 'to'].map((k) => {
    const [lat, lng] = (u.searchParams.get(k) ?? '').split(',');
    return { lat: num(lat ?? null), lng: num(lng ?? null) };
  });
  if (!inSa(a.lat, a.lng) || !inSa(b.lat, b.lng)) return apiError(400, 'Choose somewhere in South Africa.');
  if (!(await apiRateLimit(await apiViewer(), 'route-leg', 120, 60))) return apiError(429, 'Slow down a little and try again.');
  try {
    const leg = await roadLeg(a as { lat: number; lng: number }, b as { lat: number; lng: number });
    return json(leg, { headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=2592000' } });
  } catch (err) {
    console.error('[route-leg]', (err as Error).message);
    return apiError(503, 'Road routes are unavailable right now.');
  }
}
