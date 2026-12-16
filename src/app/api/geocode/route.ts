import { apiError, apiRateLimit, apiViewer, json } from '@/server/api';
import { searchLocations } from '@/server/geocode';
import { CITIES } from '@/lib/cities';

/** GET /api/geocode?q=&near=lat,lng — find a town, suburb or landmark in South Africa. Public (the Explore search box). */
export async function GET(req: Request) {
  const user = await apiViewer();
  const params = new URL(req.url).searchParams;
  const q = (params.get('q') ?? '').trim();
  // Optional `near=lat,lng` (the person's location or the map's centre) puts close matches first.
  const [lat, lng] = (params.get('near') ?? '').split(',').map(Number);
  const near = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : undefined;
  if (q.length < 2) return json({ results: [] });
  // Instant answers for our listed cities; only unknown places go to the geocoder.
  const local = CITIES.filter((c) => c.name.toLowerCase().startsWith(q.toLowerCase())).map((c) => ({
    label: `${c.name}, ${c.province}`,
    lat: c.lat,
    lng: c.lng,
    type: 'city',
    bbox: null,
  }));
  if (local.length) return json({ results: local });
  if (!(await apiRateLimit(user, 'geocode', user ? 30 : 15, 60))) return apiError(429, 'Too many searches — try again in a minute.');
  try {
    return json({ results: await searchLocations(q, near) });
  } catch {
    return apiError(503, 'Location search is unavailable right now.');
  }
}
