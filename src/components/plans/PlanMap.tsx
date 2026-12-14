'use client';

import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';
import type { GeoJSONSource, Map as MlMap, Marker } from 'maplibre-gl';
import { Maximize2, Minimize2, Navigation } from 'lucide-react';
import { MAP_BG, MAP_STYLE_URL, warmStyle } from '@/components/explore/mapStyle';
import { inkOn } from '@/lib/colors';
import { directionsUrl } from '@/lib/plans';

export interface MapStop {
  id: string;
  n: number;
  title: string;
  time: string | null;
  place: string | null;
  lat: number | null;
  lng: number | null;
  color: string;
}

type Located = MapStop & { lat: number; lng: number };

/**
 * The day on a map: numbered stops in the category colours, joined in order by a dashed
 * line (straight between stops: it shows the order, not the road route). Full screen shows
 * a strip of stop cards to swipe through.
 */
export function PlanMap({ stops, anchor, title }: { stops: MapStop[]; anchor: { lat: number; lng: number }; title: string }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const fit = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [full, setFull] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const strip = useRef<HTMLOListElement>(null);
  const located = stops.filter((s): s is Located => s.lat != null && s.lng != null);
  const key = located.map((s) => `${s.id}:${s.n}:${s.lat}:${s.lng}:${s.color}`).join('|');

  useEffect(() => {
    let cancelled = false;
    let map: MlMap | null = null;
    // Read the box now: a page transition can empty the ref while the import loads.
    const box = el.current;
    if (!box) return;
    (async () => {
      const ml = await import('maplibre-gl');
      if (cancelled) return;
      ml.setWorkerUrl(`/vendor/maplibre-gl-worker-${ml.getVersion()}.mjs`);
      map = new ml.Map({
        container: box,
        style: MAP_STYLE_URL,
        center: [anchor.lng, anchor.lat],
        zoom: 12,
        minZoom: 5,
        maxZoom: 17,
        attributionControl: { compact: true },
        cooperativeGestures: true,
      });
      mapRef.current = map;
      map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
      map.on('error', (e) => {
        if (!map?.isStyleLoaded() && /style|Failed to fetch/i.test(String(e.error?.message))) setFailed(true);
      });
      map.on('load', () => {
        if (!map) return;
        warmStyle(map);
        map.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        map.addLayer({ id: 'route-casing', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 8 } });
        map.addLayer({
          id: 'route',
          type: 'line',
          source: 'route',
          layout: { 'line-cap': 'round', 'line-join': 'round' },
          paint: { 'line-color': '#000000', 'line-width': 3.5, 'line-dasharray': [0.1, 2.4] },
        });
        setReady(true);
      });
    })().catch(() => setFailed(true));
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
    // The map is made once; stops are pushed in below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    let cancelled = false;
    (async () => {
      const ml = await import('maplibre-gl');
      if (cancelled) return;
      (map.getSource('route') as GeoJSONSource | undefined)?.setData({
        type: 'FeatureCollection',
        features:
          located.length > 1
            ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: located.map((s) => [s.lng, s.lat]) } }]
            : [],
      });
      markers.current.forEach((m) => m.remove());
      markers.current = located.map((s) => {
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'plan-pin';
        pin.style.background = s.color;
        pin.style.color = inkOn(s.color);
        pin.dataset.stop = s.id;
        pin.setAttribute('aria-label', `Stop ${s.n}: ${s.title}${s.time ? ` at ${s.time}` : ''}`);
        pin.innerHTML = `<span>${s.n}</span>${s.time ? `<small>${s.time}</small>` : ''}`;
        pin.addEventListener('click', () => {
          setCurrent(s.id);
          strip.current?.querySelector(`[data-stop="${s.id}"]`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        });
        return new ml.Marker({ element: pin }).setLngLat([s.lng, s.lat]).addTo(map);
      });
      fit.current = () => {
        if (located.length === 1) map.jumpTo({ center: [located[0].lng, located[0].lat], zoom: 14 });
        else if (located.length > 1) {
          const b = new ml.LngLatBounds();
          located.forEach((s) => b.extend([s.lng, s.lat]));
          const tall = map.getContainer().clientHeight > 500;
          map.fitBounds(b, { padding: { top: 70, bottom: tall ? 230 : 50, left: 50, right: 50 }, maxZoom: 15, duration: 0 });
        }
      };
      fit.current();
    })();
    return () => {
      cancelled = true;
    };
    // `key` captures every change to the located stops.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key]);

  useEffect(() => {
    document.querySelectorAll<HTMLElement>('.plan-pin').forEach((p) => p.toggleAttribute('data-current', p.dataset.stop === current));
  }, [current, key]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.resize();
    fit.current();
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [full]);

  const focusStop = (s: MapStop) => {
    setCurrent(s.id);
    if (s.lat != null && s.lng != null) mapRef.current?.easeTo({ center: [s.lng, s.lat], zoom: Math.max(mapRef.current.getZoom(), 14), duration: 700 });
  };

  const route = directionsUrl(located);
  const cur = located.find((s) => s.id === current);

  return (
    <div
      className={
        full
          ? 'fixed inset-0 z-[80] bg-paper'
          : 'relative h-[260px] overflow-hidden rounded-[18px] border-[1.5px] border-ink sm:h-[340px] lg:h-[min(70vh,620px)]'
      }
      role={full ? 'dialog' : undefined}
      aria-modal={full ? true : undefined}
      aria-label={full ? `${title} on the map` : undefined}
    >
      <div ref={el} style={{ position: 'absolute', inset: 0, background: MAP_BG }} role="region" aria-label={`Map of the stops in ${title}`} />
      {failed ? (
        <div className="absolute inset-0 grid place-items-center bg-paper/90 p-6 text-center text-sm text-ink-3">The map couldn’t load. The stops are all listed on this page.</div>
      ) : !located.length ? (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 rounded-2xl bg-paper/95 p-3 text-center text-sm font-medium shadow-[var(--shadow-lift)]">
          Add a stop with a place and it shows up here.
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setFull((f) => !f)}
        className={`absolute left-3 z-10 flex h-10 items-center gap-2 rounded-full border-[1.5px] border-ink bg-paper px-4 text-sm font-bold shadow-[3px_3px_0_#000] ${full ? 'top-[max(12px,env(safe-area-inset-top))]' : 'top-3'}`}
      >
        {full ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
        {full ? 'Close map' : 'Full screen'}
      </button>

      {full && located.length ? (
        <div className="pb-safe absolute inset-x-0 bottom-0 z-10 rounded-t-[22px] bg-paper pt-3 shadow-[0_-10px_30px_-12px_rgba(0,0,0,0.3)]">
          <ol ref={strip} className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3" aria-label="Stops">
            {located.map((s) => (
              <li key={s.id} data-stop={s.id} className="snap-center">
                <button
                  type="button"
                  onClick={() => focusStop(s)}
                  aria-current={current === s.id ? 'step' : undefined}
                  className={`w-[220px] rounded-2xl border-[1.5px] p-3 text-left transition-shadow ${current === s.id ? 'border-ink shadow-[3px_3px_0_#000]' : 'border-line'}`}
                >
                  <span className="flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-full text-xs font-extrabold shadow-[0_0_0_1.5px_#000]" style={{ background: s.color, color: inkOn(s.color) }}>
                      {s.n}
                    </span>
                    {s.time ? <mark className="mark">{s.time}</mark> : null}
                  </span>
                  <span className="mt-1.5 block truncate font-bold">{s.title}</span>
                  {s.place ? <span className="block truncate text-xs text-ink-3">{s.place}</span> : null}
                </button>
              </li>
            ))}
          </ol>
          {route ? (
            <div className="flex gap-2 px-4 pb-4">
              <a
                href={cur ? directionsUrl([cur])! : route}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary flex-1"
              >
                <Navigation size={16} aria-hidden="true" /> {cur ? `Directions to stop ${cur.n}` : 'Directions for the day'}
              </a>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
