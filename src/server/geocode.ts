import 'server-only';
import { nameMatches, searchWords } from '@/lib/search-match';
import { maybeOne, query, sql } from './db';
import { env, userAgent } from './env';
import { nominatimFetch } from './places/osm';

export interface GeoResult {
  label: string;
  lat: number;
  lng: number;
  type: string;
  bbox: [number, number, number, number] | null; // south, north, west, east
}

/** A raw match, with what is needed to judge it. */
interface Hit extends GeoResult {
  name: string;
  street: boolean;
  /** OSM key: place, natural, tourism, amenity, shop... */
  key: string;
}

type Point = { lat: number; lng: number };

const NEAR_DEG = 0.45; // Nominatim box of about 50 km each way
const NEAR_KM = 60;
const SA = { south: -35, north: -22, west: 16.3, east: 33 };
const BUSINESS = new Set(['amenity', 'shop', 'office', 'craft', 'building', 'highway']);
const ROAD_WORDS = /\b(street|st|road|rd|avenue|ave|drive|dr|lane|way|crescent|close|boulevard)\b/i;

function km(a: Point, b: Point) {
  const r = Math.PI / 180;
  const x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r);
  const y = (b.lat - a.lat) * r;
  return 6371 * Math.hypot(x, y);
}

/**
 * Search South African places (towns, suburbs, landmarks, shops) via OpenStreetMap.
 * Only names that answer what was typed count (typos of one letter allowed), and streets only
 * when a street was asked for. With `near`, matches within about 60 km come first, closest first;
 * the whole country is searched only when nothing near matches. Nominatim is tried first, and
 * Photon's forgiving search fills in typos and spellings Nominatim misses ("Nandos", "Sandtn").
 */
export async function searchLocations(q: string, near?: Point): Promise<GeoResult[]> {
  const text = q.trim().slice(0, 120);
  if (text.length < 2) return [];
  const wantsRoad = ROAD_WORDS.test(text);
  const fit = (hits: Hit[]) => hits.filter((h) => (wantsRoad || !h.street) && nameMatches(text, h.name));
  // A place with exactly that name first ("Muizenberg" above Muizenberg Cemetery), then closest
  // when near, else the order the search engine ranked by importance. Shops and restaurants
  // are left to distance, so the closest Spur or KFC wins.
  const typed = searchWords(text).join(' ');
  const exact = (h: Hit) => (!BUSINESS.has(h.key) && searchWords(h.name).join(' ') === typed ? 0 : 1);
  const best = (hits: Hit[], from?: Point) => {
    const seen = new Set<string>();
    const order = hits.map((h, i) => ({ h, i }));
    order.sort((a, b) => exact(a.h) - exact(b.h) || (from ? km(from, a.h) - km(from, b.h) : a.i - b.i));
    const out = order.map((o) => o.h).filter((h) => {
      const key = `${h.name.toLowerCase()}@${h.lat.toFixed(3)},${h.lng.toFixed(3)}`;
      return !seen.has(key) && seen.add(key);
    });
    return out.slice(0, 6).map(({ label, lat, lng, type, bbox }) => ({ label, lat, lng, type, bbox }));
  };
  const safe = (p: Promise<Hit[]>) => p.catch(() => [] as Hit[]);

  if (near) {
    const close = fit(await safe(nominatim(text, near)));
    if (close.length < 3) close.push(...fit(await safe(photon(text, near))).filter((h) => km(near, h) <= NEAR_KM));
    if (close.length >= 3) return best(close, near);
    // Few near: show those first, then the best matches elsewhere ("Kirstenbosch" from Joburg).
    const all = fit(await safe(nominatim(text)));
    if (all.length < 3) all.push(...fit(await safe(photon(text))));
    const seen = new Set<string>();
    return [...best(close, near), ...best(all)].filter((r) => !seen.has(`${r.lat.toFixed(3)},${r.lng.toFixed(3)}`) && seen.add(`${r.lat.toFixed(3)},${r.lng.toFixed(3)}`)).slice(0, 6);
  }
  const all = fit(await safe(nominatim(text)));
  if (all.length < 3) all.push(...fit(await safe(photon(text))));
  return best(all);
}

async function cached(key: string, load: () => Promise<Hit[]>): Promise<Hit[]> {
  const row = await maybeOne<{ label: string; found: boolean }>(sql`
    select label, found from geocode_cache where query = ${key} and created_at > now() - interval '30 days'`);
  if (row) return row.found ? (JSON.parse(row.label) as Hit[]) : [];
  const hits = await load();
  await query(sql`
    insert into geocode_cache (query, found, label) values (${key}, ${hits.length > 0}, ${JSON.stringify(hits)})
    on conflict (query) do update set found = excluded.found, label = excluded.label, created_at = now()`);
  return hits;
}

const cell = (near?: Point) => (near ? `@${near.lat.toFixed(1)},${near.lng.toFixed(1)}` : ''); // about 10 km

function nominatim(text: string, near?: Point): Promise<Hit[]> {
  return cached(`nom3:${text.toLowerCase()}${cell(near)}`, async () => {
    const url = new URL('/search', env.NOMINATIM_URL);
    url.searchParams.set('q', text);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('countrycodes', 'za');
    url.searchParams.set('limit', near ? '15' : '10');
    if (near) {
      const { lat, lng } = near;
      url.searchParams.set('viewbox', `${lng - NEAR_DEG},${lat + NEAR_DEG},${lng + NEAR_DEG},${lat - NEAR_DEG}`);
      url.searchParams.set('bounded', '1');
    }
    const res = await nominatimFetch(url);
    if (!res.ok) throw new Error(`Location search failed (HTTP ${res.status})`);
    const rows = (await res.json()) as {
      display_name: string;
      name?: string;
      lat: string;
      lon: string;
      category?: string;
      type: string;
      addresstype?: string;
      boundingbox?: string[];
    }[];
    return rows.map((r) => ({
      label: r.display_name.replace(/, South Africa$/, ''),
      name: r.name || r.display_name.split(',')[0],
      street: r.category === 'highway',
      key: r.category ?? '',
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lon),
      type: r.addresstype ?? r.type,
      bbox: r.boundingbox ? (r.boundingbox.map(Number) as [number, number, number, number]) : null,
    }));
  });
}

function photon(text: string, near?: Point): Promise<Hit[]> {
  return cached(`pho3:${text.toLowerCase()}${cell(near)}`, async () => {
    const url = new URL('/api/', env.PHOTON_URL);
    url.searchParams.set('q', text);
    url.searchParams.set('limit', '15');
    url.searchParams.set('lang', 'en');
    url.searchParams.set('bbox', `${SA.west},${SA.south},${SA.east},${SA.north}`);
    if (near) {
      url.searchParams.set('lat', String(near.lat));
      url.searchParams.set('lon', String(near.lng));
    }
    const res = await fetch(url, { headers: { 'User-Agent': userAgent() }, signal: AbortSignal.timeout(8_000), cache: 'no-store' });
    if (!res.ok) throw new Error(`Photon HTTP ${res.status}`);
    const data = (await res.json()) as {
      features?: { geometry: { coordinates: [number, number] }; properties: Record<string, unknown> }[];
    };
    const hits: Hit[] = [];
    for (const f of data.features ?? []) {
      const p = f.properties;
      if (p.countrycode !== 'ZA' || typeof p.name !== 'string') continue;
      const [lng, lat] = f.geometry.coordinates;
      const parts = [p.name, p.street, p.district ?? p.locality, p.city, p.state].filter(
        (x, i, a): x is string => typeof x === 'string' && x.length > 0 && a.indexOf(x) === i,
      );
      const e = Array.isArray(p.extent) ? (p.extent as number[]) : null; // west, north, east, south
      hits.push({
        label: parts.join(', '),
        name: p.name,
        street: p.osm_key === 'highway',
        key: String(p.osm_key ?? ''),
        lat,
        lng,
        type: String(p.osm_value ?? p.type ?? 'place'),
        bbox: e ? [e[3], e[1], e[0], e[2]] : null,
      });
    }
    return hits;
  });
}

/** Best single coordinate for a venue/address (cached, including misses). */
export async function geocodeOne(text: string): Promise<{ lat: number; lng: number } | null> {
  const key = `one:${text.trim().toLowerCase().slice(0, 200)}`;
  const cached = await maybeOne<{ found: boolean; lat: number | null; lng: number | null }>(sql`
    select found, lat, lng from geocode_cache where query = ${key}`);
  if (cached) return cached.found && cached.lat != null && cached.lng != null ? { lat: cached.lat, lng: cached.lng } : null;
  const url = new URL('/search', env.NOMINATIM_URL);
  url.searchParams.set('q', text.slice(0, 200));
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('countrycodes', 'za');
  url.searchParams.set('limit', '1');
  const res = await nominatimFetch(url);
  if (!res.ok) return null;
  const [hit] = (await res.json()) as { lat: string; lon: string; display_name: string }[];
  await query(sql`
    insert into geocode_cache (query, found, lat, lng, label)
    values (${key}, ${!!hit}, ${hit ? parseFloat(hit.lat) : null}, ${hit ? parseFloat(hit.lon) : null}, ${hit?.display_name ?? null})
    on conflict (query) do nothing`);
  return hit ? { lat: parseFloat(hit.lat), lng: parseFloat(hit.lon) } : null;
}

/** Reverse geocode a coordinate to a short area name (for "use my location"). */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  const key = `rev:${lat.toFixed(3)},${lng.toFixed(3)}`;
  const cached = await maybeOne<{ label: string | null }>(sql`select label from geocode_cache where query = ${key}`);
  if (cached) return cached.label;
  const url = new URL('/reverse', env.NOMINATIM_URL);
  url.searchParams.set('lat', lat.toFixed(5));
  url.searchParams.set('lon', lng.toFixed(5));
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('zoom', '14');
  const res = await nominatimFetch(url);
  if (!res.ok) return null;
  const d = (await res.json()) as { address?: Record<string, string> };
  const a = d.address ?? {};
  const label = a.suburb ?? a.town ?? a.city ?? a.village ?? a.county ?? null;
  await query(sql`
    insert into geocode_cache (query, found, lat, lng, label) values (${key}, ${!!label}, ${lat}, ${lng}, ${label})
    on conflict (query) do nothing`);
  return label;
}
