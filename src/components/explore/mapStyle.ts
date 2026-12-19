import type { Map as MlMap } from 'maplibre-gl';

/** Free, keyless vector tiles from OpenFreeMap (OpenStreetMap data). */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

/** Restyle the neutral Positron map in Somer's summer look: warm cream land, soft greens, shallow teal water. */
export const MAP_BG = '#faf6ed';
const PAINT: Record<string, Record<string, unknown>> = {
  background: { 'background-color': MAP_BG },
  park: { 'fill-color': '#deebbb' },
  water: { 'fill-color': '#addbd6' },
  landcover_wood: { 'fill-color': '#d6ead2' },
  landuse_residential: { 'fill-color': '#f7e9de' },
  building: { 'fill-color': '#f0dccf' },
  waterway: { 'line-color': '#addbd6' },
  highway_minor: { 'line-color': '#ffffff' },
  highway_path: { 'line-color': '#ffffff' },
  highway_major_casing: { 'line-color': '#efd5c6' },
  highway_major_inner: { 'line-color': '#ffffff' },
  highway_motorway_casing: { 'line-color': '#efd5c6' },
  road_area_pier: { 'fill-color': MAP_BG },
  road_pier: { 'line-color': MAP_BG },
};

export function warmStyle(map: MlMap) {
  for (const layer of map.getStyle().layers ?? []) {
    const paint = PAINT[layer.id];
    if (paint) {
      for (const [k, v] of Object.entries(paint)) {
        try {
          map.setPaintProperty(layer.id, k as never, v as never);
        } catch {
          /* layer property not present in this style version */
        }
      }
    }
    if (layer.type === 'symbol') {
      try {
        const isWater = layer.id.startsWith('water');
        map.setPaintProperty(layer.id, 'text-color', isWater ? '#3f6f99' : layer.id.startsWith('label_') ? '#04302f' : '#56628a');
        map.setPaintProperty(layer.id, 'text-halo-color', '#fff7ea');
      } catch {
        /* symbol layers without text */
      }
    }
  }
}

export function directionsLinks(lat: number, lng: number) {
  return {
    google: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    waze: `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`,
    apple: `https://maps.apple.com/?daddr=${lat},${lng}`,
  };
}
