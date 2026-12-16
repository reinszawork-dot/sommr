'use client';

import 'maplibre-gl/dist/maplibre-gl.css';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { GeoJSONSource, Map as MlMap, Marker } from 'maplibre-gl';
import { AnimatePresence, m } from 'motion/react';
import { CalendarDays, ChevronUp, Info, LocateFixed, Route, Search, X } from 'lucide-react';
import { CategoryDot, CategoryGlyph, type CategoryLite } from '@/components/common/CategoryGlyph';
import { useSignUpPrompt } from '@/components/shell/SignUpPrompt';
import { inkOn } from '@/lib/colors';
import { MOODS, type Mood } from '@/lib/moods';
import { distanceLabel } from '@/components/places/PlaceCard';
import { CategoryIcon } from '@/components/ui/Icon';
import { Spinner, SunLoader } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { haversineKm } from '@/lib/cities';
import { kindsForWords } from '@/lib/place-words';
import type { PlaceDto } from '@/server/api';
import { LocationSearch, type GeoResult } from './LocationSearch';
import { addCategoryMarkers } from './markerImages';
import { MAP_BG, MAP_STYLE_URL, warmStyle } from './mapStyle';
import { PlaceDetail, type PlaceDetailData } from './PlaceDetail';

export interface ExploreCategory extends CategoryLite {
  events: boolean;
}

interface EventPin {
  id: string;
  title: string;
  lat: number;
  lng: number;
  category: string;
  startsAt: string;
  venue: string | null;
}

type Selection = { kind: 'place'; id: string } | { kind: 'event'; id: string } | null;

function useIsDesktop() {
  const [desktop, setDesktop] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return desktop;
}

export function ExploreMap({
  categories,
  center,
  initialCategory,
  initialPlaceId,
}: {
  categories: ExploreCategory[];
  center: { lat: number; lng: number; zoom: number };
  initialCategory: string | null;
  initialPlaceId: string | null;
}) {
  const toast = useToast();
  const desktop = useIsDesktop();
  // Desktop frames the map inside the page, phones fill the screen: the map box moves, so the map is made again when this changes.
  const layout = desktop === null ? 'wait' : desktop ? 'framed' : 'full';
  const mapEl = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const userMarker = useRef<Marker | null>(null);
  const fetchCtrl = useRef<AbortController | null>(null);
  const [ready, setReady] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [selectedCats, setSelectedCats] = useState<string[]>(initialCategory ? [initialCategory] : []);
  const [places, setPlaces] = useState<PlaceDto[]>([]);
  const [events, setEvents] = useState<EventPin[]>([]);
  const [loading, setLoading] = useState(false);
  const [zoomedOut, setZoomedOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selection, setSelection] = useState<Selection>(initialPlaceId ? { kind: 'place', id: initialPlaceId } : null);
  const [detail, setDetail] = useState<PlaceDetailData | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  // Phone list sheet: peek (just the title), half (map and list), full (the list takes the screen).
  const [sheet, setSheet] = useState<'peek' | 'half' | 'full'>(initialPlaceId ? 'half' : 'peek');
  const sheetOpen = sheet !== 'peek';
  const openSheet = () => setSheet((s) => (s === 'peek' ? 'half' : s));
  const touchY = useRef<number | null>(null);
  // Laptop sidebar: scrolling the list folds away the title, search and filters; back at the top they return.
  const [listScrolled, setListScrolled] = useState(false);
  const swiped = useRef(false);
  const [filter, setFilter] = useState('');
  const [viewCenter, setViewCenter] = useState({ lat: center.lat, lng: center.lng });
  const [locating, setLocating] = useState(false);
  const [mood, setMood] = useState<Mood | null>(null);
  const [keyOpen, setKeyOpen] = useState(false);
  const sprite = useRef<HTMLDivElement>(null);
  const askToJoin = useSignUpPrompt();

  const catMap = useMemo(() => new Map(categories.map((c) => [c.slug, c])), [categories]);
  const activeCats = selectedCats.length ? selectedCats : categories.map((c) => c.slug);
  const catKey = activeCats.join(',');

  // ── Create the map once ──
  useEffect(() => {
    let cancelled = false;
    let map: MlMap | null = null;
    // Read the box now: React empties the ref while a page transition hides this page, which can be just when the import lands.
    const box = mapEl.current;
    if (!box || layout === 'wait') return;
    (async () => {
      const ml = await import('maplibre-gl');
      if (cancelled) return;
      ml.setWorkerUrl(`/vendor/maplibre-gl-worker-${ml.getVersion()}.mjs`);
      map = new ml.Map({
        container: box,
        style: MAP_STYLE_URL,
        center: [center.lng, center.lat],
        zoom: center.zoom,
        minZoom: 5,
        maxZoom: 18,
        maxBounds: [
          [10, -40],
          [40, -15],
        ],
        attributionControl: { compact: true },
        cooperativeGestures: false,
      });
      mapRef.current = map;
      map.addControl(new ml.NavigationControl({ showCompass: false }), 'bottom-right');
      map.on('error', (e) => {
        if (!map?.isStyleLoaded() && /style|Failed to fetch/i.test(String(e.error?.message))) setMapFailed(true);
      });
      map.on('load', async () => {
        if (!map) return;
        warmStyle(map);
        await addCategoryMarkers(map, sprite.current, categories);
        if (cancelled || !map) return;
        map.addSource('places', { type: 'geojson', data: { type: 'FeatureCollection', features: [] }, cluster: true, clusterRadius: 42, clusterMaxZoom: 14 });
        map.addSource('events', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        map.addLayer({
          id: 'clusters',
          type: 'circle',
          source: 'places',
          filter: ['has', 'point_count'],
          paint: {
            'circle-color': '#d61f69',
            'circle-radius': ['step', ['get', 'point_count'], 15, 10, 19, 40, 24],
            'circle-stroke-width': 3,
            'circle-stroke-color': '#fff7ea',
          },
        });
        map.addLayer({
          id: 'cluster-count',
          type: 'symbol',
          source: 'places',
          filter: ['has', 'point_count'],
          layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 12 },
          paint: { 'text-color': '#fff7ea' },
        });
        map.addLayer({
          id: 'selected-halo',
          type: 'circle',
          source: 'places',
          filter: ['==', ['get', 'id'], ''],
          paint: { 'circle-radius': 20, 'circle-color': '#ff4d8d', 'circle-opacity': 0.28 },
        });
        map.addLayer({
          id: 'points',
          type: 'circle',
          source: 'places',
          maxzoom: 13.5,
          filter: ['!', ['has', 'point_count']],
          paint: {
            'circle-color': ['get', 'color'],
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 5, 13.5, 7],
            'circle-stroke-width': 2,
            'circle-stroke-color': '#fff7ea',
          },
        });
        // Closer in, each dot becomes a sticker with the icon for its kind.
        map.addLayer({
          id: 'points-icon',
          type: 'symbol',
          source: 'places',
          minzoom: 13.5,
          filter: ['!', ['has', 'point_count']],
          layout: {
            'icon-image': ['concat', 'cat-', ['get', 'category']],
            'icon-size': ['interpolate', ['linear'], ['zoom'], 13.5, 0.85, 16, 1.1],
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
          layout: {
            'text-field': ['get', 'name'],
            'text-font': ['Noto Sans Regular'],
            'text-size': 11.5,
            'text-offset': [0, 1.5],
            'text-anchor': 'top',
            'text-max-width': 9,
            'text-optional': true,
          },
          paint: { 'text-color': '#04302f', 'text-halo-color': '#fff7ea', 'text-halo-width': 1.8 },
        });
        map.addLayer({
          id: 'events-points',
          type: 'circle',
          source: 'events',
          paint: {
            'circle-color': '#ffc857',
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 6, 15, 9],
            'circle-stroke-width': 3.5,
            'circle-stroke-color': '#04302f',
          },
        });
        const pointer = () => map && (map.getCanvas().style.cursor = 'pointer');
        const unpointer = () => map && (map.getCanvas().style.cursor = '');
        for (const layer of ['points', 'points-icon', 'clusters', 'events-points']) {
          map.on('mouseenter', layer, pointer);
          map.on('mouseleave', layer, unpointer);
        }
        map.on('click', 'clusters', async (e) => {
          const f = e.features?.[0];
          if (!f || !map) return;
          const src = map.getSource('places') as GeoJSONSource;
          const zoom = await src.getClusterExpansionZoom(f.properties.cluster_id as number);
          map.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom: zoom + 0.3, duration: 600 });
        });
        for (const layer of ['points', 'points-icon']) {
          map.on('click', layer, (e) => {
            const id = e.features?.[0]?.properties?.id as string | undefined;
            if (id) {
              setSelection({ kind: 'place', id });
              openSheet();
            }
          });
        }
        map.on('click', 'events-points', (e) => {
          const id = e.features?.[0]?.properties?.id as string | undefined;
          if (id) {
            setSelection({ kind: 'event', id });
            openSheet();
          }
        });
        setReady(true);
      });
    })().catch(() => setMapFailed(true));
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
      setReady(false);
    };
    // The map is created once per layout; later centre changes use flyTo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout]);

  // ── Load places for the visible area ──
  const load = useCallback(async () => {
    const map = mapRef.current;
    if (!map) return;
    const b = map.getBounds();
    const c = map.getCenter();
    setViewCenter({ lat: c.lat, lng: c.lng });
    fetchCtrl.current?.abort();
    const ctrl = new AbortController();
    fetchCtrl.current = ctrl;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()].map((n) => n.toFixed(5)).join(','),
        categories: catKey,
      });
      const r = await fetch(`/api/places?${params}`, { signal: ctrl.signal });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? 'Couldn’t load places.');
      setPlaces(d.places);
      setEvents(d.events);
      setZoomedOut(d.zoomedOut);
      setError(d.error);
    } catch (err) {
      if (!ctrl.signal.aborted) setError((err as Error).message);
    } finally {
      if (!ctrl.signal.aborted) setLoading(false);
    }
  }, [catKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    let t: ReturnType<typeof setTimeout>;
    const onMove = () => {
      clearTimeout(t);
      t = setTimeout(load, 380);
    };
    load();
    map.on('moveend', onMove);
    return () => {
      clearTimeout(t);
      map.off('moveend', onMove);
    };
  }, [ready, load]);

  // ── Push data into the map ──
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource('places') as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: places.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [p.lng, p.lat] },
        properties: { id: p.id, name: p.name, category: p.category, color: catMap.get(p.category)?.color ?? '#7c756b' },
      })),
    });
    (map.getSource('events') as GeoJSONSource | undefined)?.setData({
      type: 'FeatureCollection',
      features: events.map((e) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [e.lng, e.lat] },
        properties: { id: e.id, name: e.title },
      })),
    });
  }, [ready, places, events, catMap]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setFilter('selected-halo', ['==', ['get', 'id'], selection?.kind === 'place' ? selection.id : '']);
  }, [ready, selection]);

  // ── Selected place details ──
  useEffect(() => {
    if (selection?.kind !== 'place') {
      setDetail(null);
      return;
    }
    const ctrl = new AbortController();
    setDetailLoading(true);
    fetch(`/api/places/${selection.id}`, { signal: ctrl.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setDetail(d);
        const map = mapRef.current;
        if (map) {
          const inView = map.getBounds().contains([d.lng, d.lat]);
          if (!inView || map.getZoom() < 14) map.easeTo({ center: [d.lng, d.lat], zoom: Math.max(map.getZoom(), 15), duration: 700 });
        }
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) {
          toast((err as Error).message || 'Couldn’t open that place.', { tone: 'error' });
          setSelection(null);
        }
      })
      .finally(() => !ctrl.signal.aborted && setDetailLoading(false));
    return () => ctrl.abort();
  }, [selection, toast]);

  // "bar", "braai", "trails": show every place of that kind on the map, not places named that.
  const kindRow = (text: string): GeoResult | null => {
    const kinds = kindsForWords(text)?.filter((s) => catMap.has(s));
    if (!kinds?.length) return null;
    const names = kinds.map((s) => catMap.get(s)!.label.toLowerCase()).join(' and ');
    return { label: `Show all ${names} near you`, lat: 0, lng: 0, type: 'kind', bbox: null, kinds };
  };

  const flyTo = (r: GeoResult) => {
    const map = mapRef.current;
    if (!map) return;
    setSelection(null);
    if (r.kinds) {
      setMood(null);
      setSelectedCats(r.kinds);
      return;
    }
    if (r.bbox && r.type !== 'city') {
      const [s, n, w, e] = r.bbox;
      map.fitBounds(
        [
          [w, s],
          [e, n],
        ],
        { padding: 60, maxZoom: 15, duration: 900 },
      );
    } else map.flyTo({ center: [r.lng, r.lat], zoom: r.type === 'city' ? 12.5 : 14, duration: 1100 });
  };

  const watch = useRef<number | null>(null);
  const [me, setMe] = useState<{ lat: number; lng: number } | null>(null);
  /** Keep a "you are here" dot on the map, moving with the person. `fly` centres on the first fix. */
  const followMe = useCallback((fly: boolean) => {
    if (!('geolocation' in navigator)) return toast('Your browser can’t share its location.', { tone: 'error' });
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    if (fly) setLocating(true);
    let first = true;
    watch.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setMe({ lat, lng });
        const map = mapRef.current;
        if (!map) return;
        if (userMarker.current) userMarker.current.setLngLat([lng, lat]);
        else {
          const ml = await import('maplibre-gl');
          const el = document.createElement('div');
          el.className = 'me-dot';
          el.setAttribute('role', 'img');
          el.setAttribute('aria-label', 'You are here');
          el.innerHTML = '<span class="me-dot-ring" aria-hidden="true"></span><span class="me-dot-core" aria-hidden="true"></span><span class="me-dot-tag" aria-hidden="true">You</span>';
          userMarker.current = new ml.Marker({ element: el }).setLngLat([lng, lat]).addTo(map);
        }
        if (first && fly) {
          setLocating(false);
          map.flyTo({ center: [lng, lat], zoom: 14.5, duration: 1100 });
        }
        first = false;
      },
      (err) => {
        setLocating(false);
        if (fly) toast(err.code === err.PERMISSION_DENIED ? 'Location permission was declined.' : 'Couldn’t get your location.', { tone: 'error' });
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    );
  }, [toast]);
  const nearMe = () => followMe(true);

  // Already allowed on this device? Show the dot straight away, without asking again.
  useEffect(() => {
    if (!ready) return;
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((p) => p.state === 'granted' && followMe(false))
      .catch(() => {});
    return () => {
      if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
      watch.current = null;
    };
  }, [ready, followMe]);

  const toggleCat = (slug: string | null) => {
    setSelection(null);
    setMood(null);
    if (!slug) return setSelectedCats([]);
    setSelectedCats((xs) => (xs.includes(slug) ? xs.filter((x) => x !== slug) : [...xs, slug]));
  };

  const pickMood = (m: Mood) => {
    setSelection(null);
    if (mood?.slug === m.slug) {
      setMood(null);
      setSelectedCats([]);
      return;
    }
    setMood(m);
    setSelectedCats(m.categories.filter((c) => catMap.has(c)));
  };

  const planHref = `/plans/new?lat=${viewCenter.lat.toFixed(5)}&lng=${viewCenter.lng.toFixed(5)}${mood ? `&mood=${mood.slug}` : ''}`;
  const planDay = (e: React.MouseEvent) => {
    if (askToJoin?.('Plan a day with friends')) e.preventDefault();
  };

  const listed = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return places
      .filter((p) => !f || p.name.toLowerCase().includes(f))
      .map((p) => ({ ...p, distanceKm: haversineKm(viewCenter.lat, viewCenter.lng, p.lat, p.lng) }))
      .sort((a, b) => Number(b.featured) - Number(a.featured) || a.distanceKm - b.distanceKm)
      .slice(0, 150);
  }, [places, filter, viewCenter]);

  const selectedEvent = selection?.kind === 'event' ? events.find((e) => e.id === selection.id) : null;

  const chips = (
    <div className={desktop ? 'flex flex-wrap gap-2 py-1' : 'scroller !gap-2 py-1'} role="group" aria-label="Filter by category">
      {MOODS.map((m) => (
        <button
          key={m.slug}
          type="button"
          className="mood-chip"
          aria-pressed={mood?.slug === m.slug}
          style={{ '--mood': m.color, '--mood-ink': inkOn(m.color) } as React.CSSProperties}
          onClick={() => pickMood(m)}
        >
          <CategoryIcon name={m.icon} size={15} strokeWidth={2.2} />
          {m.label}
        </button>
      ))}
      <span className="mx-0.5 w-px shrink-0 self-stretch bg-line-strong" aria-hidden="true" />
      <button type="button" className="chip" aria-pressed={selectedCats.length === 0} onClick={() => toggleCat(null)}>
        All
      </button>
      {categories.map((c) => (
        <button key={c.slug} type="button" className="chip !pl-1.5" aria-pressed={!mood && selectedCats.includes(c.slug)} onClick={() => toggleCat(c.slug)}>
          <CategoryDot category={c} size={24} />
          {c.label}
        </button>
      ))}
    </div>
  );

  const status = zoomedOut
    ? 'Zoom in to discover more places'
    : loading
      ? 'Finding places…'
      : error
        ? error
        : `${places.length} place${places.length === 1 ? '' : 's'}${events.length ? ` · ${events.length} event${events.length === 1 ? '' : 's'}` : ''} in view`;

  const panelKey =
    selection?.kind === 'place' ? (detailLoading || !detail ? 'loading' : `place-${detail.id}`) : selectedEvent ? `event-${selectedEvent.id}` : 'list';
  const goingDeeper = panelKey !== 'list';

  const panel = (
    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain px-5 pb-8">
      <AnimatePresence mode="wait" initial={false}>
      <m.div
        key={panelKey}
        initial={{ opacity: 0, x: goingDeeper ? 18 : -18 }}
        animate={{ opacity: 1, x: 0, transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] } }}
        exit={{ opacity: 0, x: goingDeeper ? -12 : 12, transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } }}
      >
      {selection?.kind === 'place' ? (
        detailLoading || !detail ? (
          <SunLoader label="Opening place" />
        ) : (
          <PlaceDetail
            key={detail.id}
            place={detail}
            category={catMap.get(detail.category)}
            onBack={() => setSelection(null)}
            onChange={(patch) => setPlaces((ps) => ps.map((p) => (p.id === detail.id ? { ...p, ...patch } : p)))}
          />
        )
      ) : selectedEvent ? (
        <div className="fade-in">
          <button type="button" onClick={() => setSelection(null)} className="mb-4 text-sm font-medium text-ink-3 hover:text-ink">
            ← All places
          </button>
          <span className="tag tag-sun">
            <CalendarDays size={13} aria-hidden="true" /> Event
          </span>
          <h2 className="display mt-3 text-[2rem]">{selectedEvent.title}</h2>
          <p className="mt-1 text-sm text-ink-3">
            {new Date(selectedEvent.startsAt).toLocaleString('en-ZA', { timeZone: 'Africa/Johannesburg', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
            {selectedEvent.venue ? ` · ${selectedEvent.venue}` : ''}
          </p>
          <Link href={`/events/${selectedEvent.id}`} className="btn btn-primary mt-5 w-full">
            View event
          </Link>
        </div>
      ) : (
        <>
          <div className="relative mb-3">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter places in view"
              aria-label="Filter places in view by name"
              className="input !h-10 !rounded-full !pl-10 text-sm"
            />
          </div>
          {listed.length === 0 && !loading ? (
            <div className="py-10 text-center text-sm text-ink-3">
              {zoomedOut ? 'Zoom in on the map to see places.' : error ? 'Places couldn’t load right now. Move the map to try again.' : 'Nothing here for these categories. Try another area or category.'}
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {listed.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setSelection({ kind: 'place', id: p.id })}
                    className="flex w-full items-center gap-3 py-3 text-left transition-colors hover:bg-sand/60"
                  >
                    <CategoryGlyph category={catMap.get(p.category)} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{p.name}</span>
                      <span className="block truncate text-xs text-ink-3">
                        {[catMap.get(p.category)?.label, p.suburb].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs text-ink-3">
                      {distanceLabel(p.distanceKm)}
                      {p.visited ? <span className="mt-0.5 block text-leaf">Visited</span> : p.saved ? <span className="mt-0.5 block text-sun-deep">Saved</span> : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-6 text-xs text-ink-3">
            Missing somewhere?{' '}
            <Link href="/submit/place" className="underline">
              Suggest a place
            </Link>{' '}
            · Places © OpenStreetMap contributors · Map tiles by OpenFreeMap
          </p>
        </>
      )}
      </m.div>
      </AnimatePresence>
    </div>
  );

  const app = (
    <div id={desktop ? undefined : 'main'} className={desktop ? 'explore-frame relative flex' : 'fixed inset-x-0 bottom-[var(--bottom-nav-h)] top-[var(--top-h)] flex lg:bottom-0'}>
      {desktop ? (
        <aside
          className="relative z-10 flex w-[380px] shrink-0 flex-col border-r-2 border-ink bg-cream"
          aria-label="Places"
          onScrollCapture={(e) => setListScrolled((e.target as HTMLElement).scrollTop > 24)}
          // The filters can fill most of a laptop screen, so a wheel down anywhere in the sidebar folds them first.
          onWheel={(e) => {
            const list = e.currentTarget.querySelector('.overflow-y-auto');
            if (e.deltaY > 0) setListScrolled(true);
            else if (e.deltaY < 0 && (!list || list.scrollTop <= 0)) setListScrolled(false);
          }}
        >
          <div className="space-y-3 px-5 pb-3 pt-7">
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[var(--ease-soft)] ${listScrolled ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr]'}`}
              inert={listScrolled}
            >
              <div className={`min-h-0 space-y-3 ${listScrolled ? 'overflow-hidden' : ''}`}>
                <LocationSearch onPick={flyTo} near={me ?? viewCenter} extra={kindRow} />
              </div>
            </div>
            <p className="flex items-center gap-2 text-xs text-ink-3" role="status" aria-live="polite">
              {loading ? <Spinner size={13} /> : null}
              {status}
            </p>
          </div>
          {panel}
        </aside>
      ) : null}

      <div className="relative min-w-0 flex-1">
        {/* Inline position: MapLibre's own CSS would otherwise override it with position: relative. */}
        <div ref={mapEl} style={{ position: 'absolute', inset: 0, background: MAP_BG }} role="region" aria-label="Map of places" />
        {/* Icons for the map markers, rendered once and read by addCategoryMarkers(). */}
        <div ref={sprite} hidden>
          {categories.map((c) => (
            <span key={c.slug} data-slug={c.slug}>
              <CategoryIcon name={c.icon} size={24} />
            </span>
          ))}
        </div>
        {mapFailed ? (
          <div className="absolute inset-0 grid place-items-center bg-cream/90 p-6 text-center">
            <div className="max-w-sm">
              <Info className="mx-auto text-sun-deep" aria-hidden="true" />
              <p className="mt-3 font-semibold">The map couldn’t load</p>
              <p className="mt-1 text-sm text-ink-3">Check your connection and refresh. You can still browse the list of places.</p>
            </div>
          </div>
        ) : null}

        {desktop === false ? (
          <div className="absolute inset-x-0 top-0 z-10 space-y-2 bg-gradient-to-b from-cream via-cream/80 to-transparent px-3 pb-6 pt-3">
            <LocationSearch onPick={flyTo} near={me ?? viewCenter} extra={kindRow} />
            {chips}
          </div>
        ) : null}

        {loading || zoomedOut ? (
          <div className="pointer-events-none absolute left-1/2 top-[136px] z-10 -translate-x-1/2 lg:top-5">
            <span className="flex items-center gap-2 rounded-full bg-ink/90 px-4 py-2 text-xs font-medium text-cream shadow-[var(--shadow-float)] fade-in">
              {loading ? <Spinner size={13} /> : null}
              {status}
            </span>
          </div>
        ) : null}

        {/* The key: every kind of place in view, its colour and icon. Tap one to show or hide it. */}
        <div className="absolute right-3 top-[124px] z-10 flex flex-col items-end gap-2 lg:top-4">
          <button
            type="button"
            className="h-10 rounded-full border-[1.5px] border-ink bg-paper px-4 text-sm font-bold shadow-[3px_3px_0_#000] transition-transform active:scale-95"
            aria-expanded={keyOpen}
            aria-controls="map-key"
            onClick={() => setKeyOpen((o) => !o)}
          >
            {keyOpen ? 'Hide key' : 'Key'}
          </button>
          {keyOpen ? (
            <div id="map-key" className="max-h-[46vh] w-[208px] overflow-y-auto rounded-2xl border-[1.5px] border-ink bg-paper p-3 shadow-[4px_4px_0_#000] fade-in">
              <p className="mb-1.5 flex items-baseline justify-between text-sm font-bold">
                Key <span className="text-[11px] font-medium text-ink-3">Tap to show or hide</span>
              </p>
              <ul className="space-y-0.5">
                {categories.map((c) => {
                  const on = activeCats.includes(c.slug);
                  return (
                    <li key={c.slug}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          setMood(null);
                          setSelection(null);
                          const base = selectedCats.length ? selectedCats : categories.map((x) => x.slug);
                          const next = on ? base.filter((x) => x !== c.slug) : [...base, c.slug];
                          setSelectedCats(next.length === categories.length || next.length === 0 ? [] : next);
                        }}
                        className={`flex w-full items-center gap-2 rounded-lg px-1 py-1 text-left text-[13px] font-semibold transition-opacity hover:bg-sand ${on ? '' : 'opacity-40'}`}
                      >
                        <CategoryDot category={c} size={20} />
                        {c.label}
                      </button>
                    </li>
                  );
                })}
                <li className="flex items-center gap-2 px-1 py-1 text-[13px] font-semibold">
                  <span className="h-5 w-5 shrink-0 rounded-full border-[3.5px] border-ink bg-paper" aria-hidden="true" />
                  Events
                </li>
              </ul>
            </div>
          ) : null}
        </div>

        {mood ? (
          <div className="absolute left-3 right-[92px] top-[124px] z-10 lg:left-4 lg:right-auto lg:top-4 lg:w-[340px]">
            <div className="flex items-center gap-3 rounded-2xl border-[1.5px] border-ink bg-paper p-3 shadow-[4px_4px_0_#000] fade-in">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full shadow-[0_0_0_1.5px_#000]" style={{ background: mood.color, color: inkOn(mood.color) }} aria-hidden="true">
                <CategoryIcon name={mood.icon} size={19} strokeWidth={2.2} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold leading-tight">{mood.label}</span>
                <Link href={`/moods/${mood.slug}`} className="text-xs font-semibold underline underline-offset-2">
                  Ideas and plans to steal
                </Link>
              </span>
              <button type="button" onClick={() => pickMood(mood)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-sand" aria-label={`Stop showing ${mood.label}`}>
                <X size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        <Link
          href={planHref}
          onClick={planDay}
          className="absolute bottom-[132px] left-3 z-10 flex h-12 items-center gap-2 rounded-full bg-pink-deep px-5 text-[0.95rem] font-bold text-cream shadow-[0_12px_26px_-12px_rgba(0,0,0,0.6)] transition-transform active:scale-95 lg:bottom-8 lg:left-4"
        >
          <Route size={18} aria-hidden="true" />
          Plan a day here
        </Link>

        <button
          type="button"
          onClick={nearMe}
          disabled={locating}
          className="absolute bottom-[132px] right-3 z-10 grid h-11 w-11 place-items-center rounded-full border border-line bg-paper shadow-[var(--shadow-card)] transition-transform active:scale-95 lg:bottom-28 lg:right-[10px]"
          aria-label="Show places near me"
        >
          {locating ? <Spinner /> : <LocateFixed size={19} className="text-sea-ink" aria-hidden="true" />}
        </button>
      </div>

      {desktop === false ? (
        <section
          className="absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-[18px] border-t border-line bg-cream shadow-[0_-12px_40px_-20px_rgba(31,28,24,0.35)] transition-[height] duration-500 ease-[var(--ease-soft)]"
          style={{ height: sheet === 'full' ? 'calc(100% - 8px)' : sheet === 'half' ? '62%' : '116px' }}
          aria-label="Places list"
        >
          <button
            type="button"
            onClick={() => {
              if (swiped.current) return void (swiped.current = false);
              setSheet((s) => (s === 'peek' ? 'half' : 'peek'));
            }}
            // Swipe the handle up or down to move the sheet one step.
            onTouchStart={(e) => {
              touchY.current = e.touches[0].clientY;
              swiped.current = false;
            }}
            onTouchEnd={(e) => {
              if (touchY.current === null) return;
              const dy = e.changedTouches[0].clientY - touchY.current;
              touchY.current = null;
              if (Math.abs(dy) < 30) return;
              swiped.current = true;
              setSheet((s) => (dy < 0 ? (s === 'peek' ? 'half' : 'full') : s === 'full' ? 'half' : 'peek'));
            }}
            className="flex w-full touch-none flex-col items-center px-5 pb-3 pt-2.5"
            aria-expanded={sheetOpen}
          >
            <span className="h-1.5 w-10 rounded-full bg-line-strong" aria-hidden="true" />
            <span className="mt-3 flex w-full items-center justify-between">
              <span className="text-left">
                <span className="block font-semibold">
                  {selection ? (selection.kind === 'place' ? detail?.name ?? 'Place' : selectedEvent?.title ?? 'Event') : 'Places in view'}
                </span>
                <span className="block text-xs text-ink-3" role="status" aria-live="polite">
                  {status}
                </span>
              </span>
              <ChevronUp size={20} className={`text-ink-3 transition-transform duration-300 ${sheetOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </span>
          </button>
          {sheetOpen ? (
            <div
              className="flex min-h-0 flex-1 flex-col"
              // Swiping up (or scrolling) the list grows the sheet to full screen; pulling down at the top brings the map back.
              onScrollCapture={(e) => {
                if (sheet === 'half' && (e.target as HTMLElement).scrollTop > 24) setSheet('full');
              }}
              onTouchStart={(e) => (touchY.current = e.touches[0].clientY)}
              onTouchMove={(e) => {
                if (touchY.current === null) return;
                if (sheet === 'half' && e.touches[0].clientY - touchY.current < -40) {
                  touchY.current = null;
                  return setSheet('full');
                }
                if (sheet !== 'full') return;
                const list = (e.target as HTMLElement).closest('.overflow-y-auto');
                if (list && list.scrollTop <= 0 && e.touches[0].clientY - touchY.current > 50) {
                  touchY.current = null;
                  setSheet('half');
                }
              }}
            >
              {panel}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );

  if (!desktop) return app;
  // Desktop: a page like the other menu pages. The painted banner, the moods and categories, then the map in a frame.
  return (
    <div id="main" className="-mt-6 pb-16 lg:-mt-10">
      <div className="pbanner" style={{ ['--pb-c' as string]: '#0d482f', ['--pb-i' as string]: 'url(/art/painted/banner-explore.webp)' }}>
        <span className="pbanner-art" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-[1240px] px-10">
          <div className="pbanner-text" aria-hidden="true">
            <p className="pbanner-title">Explore</p>
            <p className="script pbanner-script">your summer map</p>
            <p className="pbanner-body">Beaches, braai spots, markets and sundowner views near you, from OpenStreetMap.</p>
          </div>
        </div>
      </div>
      <div className="explore-filters relative mx-auto -mt-6 max-w-[1240px] px-10">{chips}</div>
      <div className="mx-auto mt-6 max-w-[1240px] px-10">{app}</div>
    </div>
  );
}
