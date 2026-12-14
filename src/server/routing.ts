import 'server-only';
import { travelEstimate } from '@/lib/plans';
import { env, userAgent } from './env';

export interface RoadLeg {
  mode: 'walk' | 'drive';
  minutes: number;
  km: number;
  /** [lng, lat] points along the road. */
  line: [number, number][];
}

type Point = { lat: number; lng: number };

// The public OSRM server asks for at most one request a second.
let osrmQueue: Promise<unknown> = Promise.resolve();
function osrmFetch(url: string): Promise<Response> {
  const run = osrmQueue.then(async () => {
    const started = Date.now();
    try {
      const get = () => fetch(url, { headers: { 'User-Agent': userAgent() }, signal: AbortSignal.timeout(6_000), cache: 'no-store' });
      // It drops a connection now and then; a second try nearly always works.
      return await get().catch(async () => {
        await new Promise((r) => setTimeout(r, 1000));
        return get();
      });
    } finally {
      await new Promise((r) => setTimeout(r, Math.max(0, 1000 - (Date.now() - started))));
    }
  });
  osrmQueue = run.catch(() => {});
  return run;
}

/** The road (or footpath) between two stops, on foot when it's a short walk. Throws when routing is unavailable. */
export async function roadLeg(a: Point, b: Point): Promise<RoadLeg> {
  const mode = travelEstimate(a, b)!.mode;
  let meters: number;
  let seconds: number;
  let line: [number, number][];
  if (env.GEOAPIFY_API_KEY) {
    const url = new URL('https://api.geoapify.com/v1/routing');
    url.searchParams.set('waypoints', `${a.lat},${a.lng}|${b.lat},${b.lng}`);
    url.searchParams.set('mode', mode);
    url.searchParams.set('apiKey', env.GEOAPIFY_API_KEY);
    const res = await fetch(url, { headers: { 'User-Agent': userAgent() }, signal: AbortSignal.timeout(6_000), cache: 'no-store' });
    if (!res.ok) throw new Error(`Geoapify routing HTTP ${res.status}`);
    const f = ((await res.json()) as { features?: { properties: { distance: number; time: number }; geometry: { coordinates: [number, number][][] } }[] }).features?.[0];
    if (!f) throw new Error('No route');
    ({ distance: meters, time: seconds } = f.properties);
    line = f.geometry.coordinates.flat();
  } else {
    const [server, profile] = mode === 'walk' ? ['routed-foot', 'foot'] : ['routed-car', 'driving'];
    const res = await osrmFetch(`${env.ROUTING_URL}/${server}/route/v1/${profile}/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`);
    if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
    const r = ((await res.json()) as { routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] }).routes?.[0];
    if (!r) throw new Error('No route');
    ({ distance: meters, duration: seconds } = r);
    line = r.geometry.coordinates;
  }
  // A few minutes to park and walk in, like the estimate does.
  const minutes = Math.max(1, Math.round(seconds / 60 + (mode === 'drive' ? 3 : 0)));
  return { mode, minutes, km: Math.round(meters / 100) / 10, line };
}
