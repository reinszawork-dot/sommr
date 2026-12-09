import type { Map as MlMap } from 'maplibre-gl';
import { inkOn } from '@/lib/colors';

/**
 * Map markers for each kind of place: a sticker-style dot in the category colour with
 * its icon, a white ring and a thin black edge, so a kind can be told apart by its icon
 * as well as its colour. The icon SVG is read from a hidden, already-rendered sprite.
 */
export async function addCategoryMarkers(map: MlMap, sprite: HTMLElement | null, categories: { slug: string; color: string }[]) {
  if (!sprite) return;
  await Promise.all(
    categories.map(async (c) => {
      const id = `cat-${c.slug}`;
      if (map.hasImage(id)) return;
      const icon = sprite.querySelector(`[data-slug="${c.slug}"] svg`);
      const inner = icon ? icon.innerHTML : '<circle cx="12" cy="12" r="3"/>';
      const ink = inkOn(c.color);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="29" fill="#000"/><circle cx="32" cy="32" r="27" fill="#fff"/><circle cx="32" cy="32" r="22" fill="${c.color}"/>
        <svg x="19" y="19" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="${ink}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>
      </svg>`;
      const img = new Image(64, 64);
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      try {
        await img.decode();
        if (!map.hasImage(id)) map.addImage(id, img, { pixelRatio: 2 });
      } catch {
        /* the plain coloured dot still shows */
      }
    }),
  );
}
