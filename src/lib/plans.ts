/** Shared helpers for day plans: times, travel estimates, sunset and sharing links. */
import { haversineKm } from './cities';
import { sunTimes } from './sun';
import { addDays, dateKey, formatTime, saParts } from './time';

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface PlanPoint {
  lat: number | null;
  lng: number | null;
}

/**
 * A rough travel time between two stops. Roads are longer than a straight line, so the
 * distance is stretched by 1.35. Under ~1.2 km people walk (4.8 km/h); otherwise we
 * assume a city drive at about 35 km/h plus a few minutes to park. Always shown as "about".
 */
export function travelEstimate(a: PlanPoint, b: PlanPoint): { minutes: number; mode: 'walk' | 'drive'; km: number } | null {
  if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
  const km = haversineKm(a.lat, a.lng, b.lat, b.lng) * 1.35;
  if (km < 1.2) return { minutes: Math.max(1, Math.round((km / 4.8) * 60)), mode: 'walk', km };
  return { minutes: Math.round((km / 35) * 60 + 3), mode: 'drive', km };
}

export function travelLabel(t: NonNullable<ReturnType<typeof travelEstimate>>): string {
  const time = t.minutes >= 60 ? `${Math.floor(t.minutes / 60)} h ${t.minutes % 60 ? `${t.minutes % 60} min` : ''}`.trim() : `${t.minutes} min`;
  return `About ${time} ${t.mode === 'walk' ? 'walk' : 'drive'}`;
}

/** Sunset (and golden hour) as 'HH:MM' for a plan's day and place. */
export function planSun(day: string, lat: number, lng: number): { sunset: string; golden: string } {
  const s = sunTimes(day, lat, lng);
  return { sunset: formatTime(s.sunset), golden: formatTime(s.goldenHour) };
}

/** A good time to arrive for sundowners: 45 minutes before sunset, rounded down to 5 minutes. */
export function sundownerTime(day: string, lat: number, lng: number): string {
  const s = sunTimes(day, lat, lng).sunset;
  const t = new Date(s.getTime() - 45 * 60_000);
  const p = saParts(t);
  const m = p.minute - (p.minute % 5);
  return `${String(p.hour).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** The next Saturday (today if it's Saturday), the usual day people plan for. */
export function nextSaturday(now: Date = new Date()): string {
  const w = saParts(now).weekday;
  return addDays(dateKey(now), (6 - w + 7) % 7);
}

/** Order stops by time; stops without a time keep their place at the end. */
export function sortStops<T extends { start_time: string | null; position: number }>(stops: T[]): T[] {
  return [...stops].sort((a, b) => {
    if (a.start_time && b.start_time) return a.start_time.localeCompare(b.start_time) || a.position - b.position;
    if (a.start_time) return -1;
    if (b.start_time) return 1;
    return a.position - b.position;
  });
}

/** One line per stop, for WhatsApp and link previews: "08:30 Coffee → 12:30 Braai". */
export function planSummary(stops: { start_time: string | null; title: string }[], sep = ' → '): string {
  return stops.map((s) => (s.start_time ? `${s.start_time} ${s.title}` : s.title)).join(sep);
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Google Maps directions through every stop that has a location, in order. */
export function directionsUrl(points: PlanPoint[]): string | null {
  const pts = points.filter((p): p is { lat: number; lng: number } => p.lat != null && p.lng != null);
  if (!pts.length) return null;
  const fmt = (p: { lat: number; lng: number }) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', fmt(pts[pts.length - 1]));
  // Google allows up to 9 waypoints in a URL; the start is "your location".
  const via = pts.slice(0, -1).slice(0, 9);
  if (via.length) url.searchParams.set('waypoints', via.map(fmt).join('|'));
  return url.toString();
}
