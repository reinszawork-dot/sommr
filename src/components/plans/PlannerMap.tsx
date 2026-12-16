'use client';

import { wheelSideways } from '@/lib/wheel-sideways';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { GeoJSONSource, Map as MlMap, MapMouseEvent, Marker } from 'maplibre-gl';
import { Heart, Search, Ticket } from 'lucide-react';
import { CategoryDot, type CategoryLite } from '@/components/common/CategoryGlyph';
import { addCategoryMarkers } from '@/components/explore/markerImages';
import { MAP_BG, MAP_STYLE_URL, warmStyle } from '@/components/explore/mapStyle';
import { CategoryIcon } from '@/components/ui/Icon';
import { Spinner } from '@/components/ui/Spinner';
import { inkOn } from '@/lib/colors';
import type { PlaceDto } from '@/server/api';
import type { Candidate } from './types';

export interface MapPin {
  id: string;
  label: string;
  title: string;
  time: string | null;
  lat: number;
  lng: number;
  color: string;
}

const empty = { type: 'FeatureCollection' as const, features: [] };

/**
 * The day on a map: numbered stops joined by the road between them. For the plan's owner it
 * is also where the day gets built: places and that day's events show as you move around,
 * tapping one offers it as a stop, and tapping anywhere else drops a pin.
 */
export function PlannerMap({
  stops,
  options,
  lines,
  anchor,
  title,
  current,
  onStop,
  picking,
  picked,
  onPick,
  onFind,
}: {
  stops: MapPin[];
  /** Lettered choices while swapping or adding. */
  options: MapPin[];
  lines: [number, number][][];
  anchor: { lat: number; lng: number };
  title: string;
  current: string | null;
  onStop: (id: string) => void;
  /** Null for people who can only look. */
  picking: { kinds: CategoryLite[]; categories: CategoryLite[]; day: string | null } | null;
  picked: Candidate | null;
  onPick: (c: Candidate | null) => void;
  onFind: (center: { lat: number; lng: number }) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const sprite = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const pinMarker = useRef<Marker | null>(null);
  const fitted = useRef('');
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  /** '' everything, '-' events, 'saved', or a kind of place. */
  const [show, setShow] = useState('');
  const [places, setPlaces] = useState<PlaceDto[]>([]);
  const [events, setEvents] = useState<(Candidate & { type: 'event' })[]>([]);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const editable = !!picking;
  // The map is made once; its click handler reads the latest values from here.
  const live = useRef({ picked, onPick, onStop, places, events });
  useEffect(() => {
    live.current = { picked, onPick, onStop, places, events };
  });

  useEffect(() => {
    // React can empty the ref during a page transition while the map code loads, so hold on to the box.
    const box = el.current;
    if (!box) return;
    let cancelled = false;
    let map: MlMap | null = null;
    let observer: ResizeObserver | null = null;
    (async () => {
      const ml = await import('maplibre-gl');
      if (cancelled) return;
      ml.setWorkerUrl(`/vendor/maplibre-gl-worker-${ml.getVersion()}.mjs`);
      map = new ml.Map({
        container: box,
        style: MAP_STYLE_URL,
        center: [anchor.lng, anchor.lat],
        zoom: 13,
        minZoom: 5,
        maxZoom: 18,
        attributionControl: { compact: true },
      });
      mapRef.current = map;
      observer = new ResizeObserver(() => map?.resize());
      observer.observe(box);
      map.addControl(new ml.NavigationControl({ showCompass: false }), 'bottom-right');
      map.on('error', (e) => {
        if (!map?.isStyleLoaded() && /style|Failed to fetch/i.test(String(e.error?.message))) setFailed(true);
      });
      map.on('load', async () => {
        if (!map) return;
        warmStyle(map);
        if (picking) await addCategoryMarkers(map, sprite.current, picking.categories);
        if (cancelled || !map) return;
        map.addSource('places', { type: 'geojson', data: empty, cluster: true, clusterRadius: 38, clusterMaxZoom: 13 });
        map.addSource('events', { type: 'geojson', data: empty });
        map.addSource('route', { type: 'geojson', data: empty });
        const round = { 'line-cap': 'round', 'line-join': 'round' } as const;
        map.addLayer({ id: 'route-casing', type: 'line', source: 'route', layout: round, paint: { 'line-color': '#ffffff', 'line-width': 9 } });
        map.addLayer({ id: 'route', type: 'line', source: 'route', layout: round, paint: { 'line-color': '#2f7de1', 'line-width': 5 } });
        map.addLayer({
          id: 'clusters',
          type: 'circle',
          source: 'places',
          filter: ['has', 'point_count'],
          paint: { 'circle-color': '#d61f69', 'circle-radius': ['step', ['get', 'point_count'], 13, 10, 16, 40, 20], 'circle-stroke-width': 2.5, 'circle-stroke-color': '#fff6ec' },
        });
        map.addLayer({
          id: 'cluster-count',
          type: 'symbol',
          source: 'places',
          filter: ['has', 'point_count'],
          layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 12 },
          paint: { 'text-color': '#fff6ec' },
        });
        map.addLayer({
          id: 'points',
          type: 'symbol',
          source: 'places',
          filter: ['!', ['has', 'point_count']],
          layout: {
            'icon-image': ['concat', 'cat-', ['get', 'category']],
            'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.6, 14, 0.85, 16, 1.1],
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
          },
        });
        map.addLayer({
          id: 'points-label',
          type: 'symbol',
          source: 'places',
          minzoom: 14.5,
          filter: ['!', ['has', 'point_count']],
          layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11.5, 'text-offset': [0, 1.5], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
          paint: { 'text-color': '#3b0f2e', 'text-halo-color': '#fff6ec', 'text-halo-width': 1.8 },
        });
        map.addLayer({
          id: 'events',
          type: 'circle',
          source: 'events',
          paint: { 'circle-color': '#ffd23f', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 6, 15, 9], 'circle-stroke-width': 3.5, 'circle-stroke-color': '#6d1d55' },
        });
        if (picking) {
          for (const layer of ['points', 'clusters', 'events']) {
            map.on('mouseenter', layer, () => map && (map.getCanvas().style.cursor = 'pointer'));
            map.on('mouseleave', layer, () => map && (map.getCanvas().style.cursor = ''));
          }
          map.on('click', async (e: MapMouseEvent) => {
            if (!map) return;
            const now = live.current;
            // A finger is wider than a dot, so look a little around the tap.
            const { x, y } = e.point;
            const hit = map.queryRenderedFeatures([[x - 9, y - 9], [x + 9, y + 9]], { layers: ['events', 'points', 'clusters'] })[0];
            if (hit?.layer.id === 'clusters') {
              const zoom = await (map.getSource('places') as GeoJSONSource).getClusterExpansionZoom(hit.properties.cluster_id as number);
              map.easeTo({ center: (hit.geometry as GeoJSON.Point).coordinates as [number, number], zoom: zoom + 0.3, duration: 600 });
            } else if (hit?.layer.id === 'events') {
              const ev = now.events.find((v) => v.id === hit.properties.id);
              if (ev) now.onPick(ev);
            } else if (hit) {
              const p = now.places.find((v) => v.id === hit.properties.id);
              if (p) now.onPick({ type: 'place', id: p.id, name: p.name, category: p.category, lat: p.lat, lng: p.lng, suburb: p.suburb });
            } else if (now.picked) now.onPick(null);
            else now.onPick({ type: 'pin', name: '', lat: e.lngLat.lat, lng: e.lngLat.lng });
          });
        }
        setReady(true);
      });
    })().catch(() => setFailed(true));
    return () => {
      cancelled = true;
      observer?.disconnect();
      map?.remove();
      mapRef.current = null;
    };
    // The map is made once; everything else is pushed in below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Places and events in view ──
  const day = picking?.day ?? null;
  const load = useCallback(
    async (signal: AbortSignal) => {
      const map = mapRef.current;
      if (!map) return;
      setLoading(true);
      setNote(null);
      try {
        let url = '/api/plans/suggest?saved=1';
        if (show !== 'saved') {
          const b = map.getBounds();
          const params = new URLSearchParams({ bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map((n) => n.toFixed(5)).join(','), categories: show });
          if (day) params.set('day', day);
          url = `/api/places?${params}`;
        }
        const r = await fetch(url, { signal });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? 'Couldn’t load places.');
        const evs = (day ? d.events ?? [] : []) as { id: string; title: string; category: string; lat: number; lng: number; time: string | null }[];
        setPlaces(d.places);
        setEvents(evs.map((e) => ({ type: 'event', id: e.id, name: e.title, category: e.category, lat: e.lat, lng: e.lng, time: e.time })));
        if (show === 'saved' && !d.places.length) setNote('No saved places yet. Tap the heart on a place to save it.');
        else if (show === '-' && !evs.length) setNote('No events here that day. Try moving the map.');
        else if (d.zoomedOut) setNote('Zoom in to see more places');
        else if (d.error) setNote('Some places couldn’t load just now.');
      } catch (err) {
        if (!signal.aborted) setNote((err as Error).message);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    },
    [show, day],
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !editable) return;
    let ctrl = new AbortController();
    let t: ReturnType<typeof setTimeout>;
    const go = () => {
      ctrl.abort();
      ctrl = new AbortController();
      load(ctrl.signal);
    };
    const onMove = () => {
      clearTimeout(t);
      t = setTimeout(go, 380);
    };
    go();
    if (show !== 'saved') map.on('moveend', onMove);
    return () => {
      clearTimeout(t);
      ctrl.abort();
      map.off('moveend', onMove);
    };
  }, [ready, editable, load, show]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const taken = new Set([...stops, ...options].map((s) => `${s.lat},${s.lng}`));
    const point = (p: { id: string; name: string; category: string; lat: number; lng: number }) => ({
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] },
      properties: { id: p.id, name: p.name, category: p.category },
    });
    const free = (p: { lat: number; lng: number }) => !taken.has(`${p.lat},${p.lng}`);
    (map.getSource('places') as GeoJSONSource).setData({ type: 'FeatureCollection', features: places.filter(free).map(point) });
    (map.getSource('events') as GeoJSONSource).setData({ type: 'FeatureCollection', features: events.filter(free).map(point) });
  }, [ready, places, events, stops, options]);

  // ── The day: road lines, numbered stops, lettered choices ──
  const lineKey = JSON.stringify(lines);
  useEffect(() => {
    if (!ready) return;
    (mapRef.current?.getSource('route') as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: lines.map((coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, lineKey]);

  // Best choice last, so it sits on top where choices overlap.
  const pins = [...stops, ...[...options].reverse()];
  const pinKey = pins.map((s) => `${s.id}:${s.label}:${s.lat}:${s.lng}:${s.color}:${s.time}:${s.title}`).join('|');
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    let cancelled = false;
    (async () => {
      const ml = await import('maplibre-gl');
      if (cancelled) return;
      markers.current.forEach((m) => m.remove());
      markers.current = pins.map((s) => {
        const letter = options.includes(s);
        const pin = document.createElement('button');
        pin.type = 'button';
        pin.className = letter ? 'plan-pin plan-pin-option' : 'plan-pin';
        pin.style.background = s.color;
        pin.style.color = inkOn(s.color);
        pin.dataset.stop = s.id;
        pin.setAttribute('aria-label', `${letter ? `Choice ${s.label}` : `Stop ${s.label}`}: ${s.title}${s.time ? ` at ${s.time}` : ''}`);
        const n = document.createElement('span');
        n.textContent = s.label;
        pin.append(n);
        if (s.time) {
          const time = document.createElement('small');
          time.textContent = s.time;
          pin.append(time);
        }
        pin.addEventListener('click', (e) => {
          e.stopPropagation();
          live.current.onStop(s.id);
        });
        return new ml.Marker({ element: pin }).setLngLat([s.lng, s.lat]).addTo(map);
      });
      // Only move the map when the stops themselves change place, not on every new time.
      const where = pins.map((s) => `${s.lat},${s.lng}`).sort().join('|');
      if (where === fitted.current || !pins.length) return;
      const first = !fitted.current;
      const bounds = map.getBounds();
      // The far-off choices would zoom the day away to nothing; people can pan to those.
      const frame = [...stops, ...options.slice(0, 4)];
      const visible = frame.every((s) => bounds.contains([s.lng, s.lat]));
      fitted.current = where;
      if (!first && visible) return;
      const b = new ml.LngLatBounds();
      frame.forEach((s) => b.extend([s.lng, s.lat]));
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      map.fitBounds(b, { padding: { top: 92, bottom: 56, left: 48, right: 48 }, maxZoom: 15, duration: first || calm ? 0 : 600 });
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, pinKey]);

  useEffect(() => {
    const map = mapRef.current;
    el.current?.querySelectorAll<HTMLElement>('.plan-pin').forEach((p) => p.toggleAttribute('data-current', p.dataset.stop === current));
    const s = pins.find((p) => p.id === current);
    if (s && map && !map.getBounds().contains([s.lng, s.lat])) map.easeTo({ center: [s.lng, s.lat], duration: 500 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, pinKey]);

  // ── What was tapped ──
  useEffect(() => {
    const map = mapRef.current;
    pinMarker.current?.remove();
    pinMarker.current = null;
    if (!ready || !map || !picked) return;
    let cancelled = false;
    (async () => {
      const ml = await import('maplibre-gl');
      if (cancelled) return;
      const dot = document.createElement('span');
      dot.className = picked.type === 'pin' ? 'plan-drop' : 'plan-halo';
      dot.setAttribute('aria-hidden', 'true');
      pinMarker.current = new ml.Marker({ element: dot, anchor: picked.type === 'pin' ? 'bottom' : 'center' }).setLngLat([picked.lng, picked.lat]).addTo(map);
      // Keep it clear of the card at the bottom of the map.
      const at = map.project([picked.lng, picked.lat]);
      const box = map.getContainer();
      if (at.y > box.clientHeight - 150 || at.y < 70 || at.x < 20 || at.x > box.clientWidth - 20) map.easeTo({ center: [picked.lng, picked.lat], offset: [0, -30], duration: 450 });
    })();
    return () => {
      cancelled = true;
    };
  }, [ready, picked]);

  const chip = (value: string, label: string, icon: React.ReactNode) => (
    <button key={value} type="button" className="chip shrink-0 !border-plum/30 !bg-paper shadow-[var(--shadow-card)] aria-pressed:!bg-sea-deep" aria-pressed={show === value} onClick={() => setShow(show === value ? '' : value)}>
      {icon}
      {label}
    </button>
  );

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div ref={el} style={{ position: 'absolute', inset: 0, background: MAP_BG }} role="region" aria-label={`Map of ${title}`} />
      {picking ? (
        <div ref={sprite} className="hidden" aria-hidden="true">
          {picking.categories.map((c) => (
            <span key={c.slug} data-slug={c.slug}>
              <CategoryIcon name={c.icon} size={24} />
            </span>
          ))}
        </div>
      ) : null}
      {failed ? <div className="absolute inset-0 grid place-items-center bg-paper/90 p-6 text-center text-sm text-ink-3">The map couldn’t load. You can still find places and build the day from the list.</div> : null}

      {picking ? (
        <div className="absolute inset-x-0 top-3 z-10">
          <div className="scroller !gap-2 px-3 pb-2" role="group" aria-label="Show on the map" onWheel={wheelSideways}>
            <button
              type="button"
              onClick={() => {
                const c = mapRef.current?.getCenter();
                onFind(c ? { lat: c.lat, lng: c.lng } : anchor);
              }}
              className="chip shrink-0 !border-plum/30 !bg-paper shadow-[var(--shadow-card)]"
            >
              <Search size={15} aria-hidden="true" /> Find a place
            </button>
            {day ? chip('-', 'Events that day', <Ticket size={15} aria-hidden="true" />) : null}
            {chip('saved', 'Saved', <Heart size={15} aria-hidden="true" />)}
            {picking.kinds.map((c) => chip(c.slug, c.label, <CategoryDot category={c} size={20} />))}
          </div>
          <p role="status" aria-live="polite" className={`ml-3 inline-flex items-center gap-2 rounded-full bg-paper/95 px-3 py-1 text-xs font-semibold text-ink-2 ${loading || note ? '' : 'sr-only'}`}>
            {loading ? (
              <>
                <Spinner size={12} /> Finding places
              </>
            ) : (
              note
            )}
          </p>
        </div>
      ) : null}
    </div>
  );
}
