import { after } from 'next/server';
import { apiError, apiRateLimit, apiUser, json, num, placeDto } from '@/server/api';
import { nearbyPlaces, placesInBbox } from '@/server/places/service';
import { getCategories } from '@/server/services/categories';

export const maxDuration = 60;

/**
 * GET /api/plans/suggest?lat=&lng=&kind=&q=
 * Real places of one kind near a point, for the "Add a stop" sheet: the stop before it,
 * or the person's area for a first stop. With q, searches names in a wider area.
 */
export async function GET(req: Request) {
  const user = await apiUser();
  if (user instanceof Response) return user;
  if (!(await apiRateLimit(user, 'plan-suggest', 60, 60))) return apiError(429, 'Slow down a little and try again.');
  const u = new URL(req.url);
  const lat = num(u.searchParams.get('lat'));
  const lng = num(u.searchParams.get('lng'));
  if (lat == null || lng == null || lat > -20 || lat < -36 || lng < 15 || lng > 34) return apiError(400, 'Choose somewhere in South Africa.');
  const cats = await getCategories('place');
  const kind = u.searchParams.get('kind');
  const cat = cats.find((c) => c.slug === kind);
  const q = (u.searchParams.get('q') ?? '').trim().slice(0, 80);

  if (q) {
    const d = 0.25;
    const rows = await placesInBbox({
      bbox: { south: lat - d, north: lat + d, west: lng - d * 1.2, east: lng + d * 1.2 },
      categories: cat ? [cat.slug] : cats.map((c) => c.slug),
      userId: user.id,
      q,
      limit: 20,
    });
    return json({ places: rows.map(placeDto) });
  }
  if (!cat) return apiError(400, 'Choose what kind of stop it is.');
  const { places, error } = await nearbyPlaces({ lat, lng, categories: [cat.slug], userId: user.id, radiusKm: 15, limit: 12, sync: cat.osm_filters.length > 0, defer: after });
  return json({ places: places.map(placeDto), error: error ?? null });
}
