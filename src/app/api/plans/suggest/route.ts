import { after } from 'next/server';
import { apiError, apiRateLimit, apiUser, json, num, placeDto } from '@/server/api';
import { nearbyPlaces, placesInBbox, savedPlaces } from '@/server/places/service';
import { getCategories } from '@/server/services/categories';
import { kindsForWords } from '@/lib/place-words';
import { nameMatches } from '@/lib/search-match';

export const maxDuration = 60;

/**
 * GET /api/plans/suggest?lat=&lng=&kind=&q=&saved=1
 * Real places of one kind near a point, for adding or swapping a stop. With q, searches
 * names in a wider area. With saved=1, the places this person saved, anywhere.
 */
export async function GET(req: Request) {
  const user = await apiUser();
  if (user instanceof Response) return user;
  if (!(await apiRateLimit(user, 'plan-suggest', 60, 60))) return apiError(429, 'Slow down a little and try again.');
  const u = new URL(req.url);
  if (u.searchParams.get('saved')) return json({ places: (await savedPlaces(user.id)).map(placeDto) });
  const lat = num(u.searchParams.get('lat'));
  const lng = num(u.searchParams.get('lng'));
  if (lat == null || lng == null || lat > -20 || lat < -36 || lng < 15 || lng > 34) return apiError(400, 'Choose somewhere in South Africa.');
  const cats = await getCategories('place');
  const kind = u.searchParams.get('kind');
  const cat = cats.find((c) => c.slug === kind);
  const q = (u.searchParams.get('q') ?? '').trim().slice(0, 80);

  // "bar", "trails", "restaurant": every place of that kind nearby, not names containing the word.
  const meant = q && !cat ? kindsForWords(q)?.filter((s) => cats.some((c) => c.slug === s)) : null;
  if (meant?.length) {
    const { places, error } = await nearbyPlaces({ lat, lng, categories: meant, userId: user.id, radiusKm: 15, limit: 24, sync: true, defer: after });
    return json({ places: places.map(placeDto), error: error ?? null });
  }
  if (q) {
    const d = 0.25;
    const bbox = { south: lat - d, north: lat + d, west: lng - d * 1.2, east: lng + d * 1.2 };
    const categories = cat ? [cat.slug] : cats.map((c) => c.slug);
    const search = (text?: string, limit = 20) => placesInBbox({ bbox, categories, userId: user.id, q: text, limit });
    let rows = await search(q);
    if (rows.length < 3) {
      // This area may not be fetched yet (Spurs come with restaurants): fetch it, then look again.
      const kinds = cat ? [cat.slug] : cats.filter((c) => c.osm_filters.length > 0).map((c) => c.slug);
      await nearbyPlaces({ lat, lng, categories: kinds, userId: user.id, radiusKm: 15, limit: 1, sync: true, defer: after });
      rows = await search(q);
    }
    if (rows.length < 3) {
      // Typos ("Nandso", "Sandtn"): forgiving match over the area's places.
      const have = new Set(rows.map((p) => p.id));
      rows = [...rows, ...(await search(undefined, 3000)).filter((p) => !have.has(p.id) && nameMatches(q, p.name))].slice(0, 20);
    }
    return json({ places: rows.map(placeDto) });
  }
  if (!cat) return apiError(400, 'Choose what kind of stop it is.');
  const { places, error } = await nearbyPlaces({ lat, lng, categories: [cat.slug], userId: user.id, radiusKm: 15, limit: 24, sync: cat.osm_filters.length > 0, defer: after });
  return json({ places: places.map(placeDto), error: error ?? null });
}
