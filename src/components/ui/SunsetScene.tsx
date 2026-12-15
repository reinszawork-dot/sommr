import { Photo } from '@/components/ui/Photo';
import type { PhotoKey } from '@/lib/photos';

/**
 * The banner behind a .sunset panel: a real summer photo (Unsplash, see lib/photos.ts) with a
 * pastel poster wash, print grain, a slow drift and the tribal band along the foot. Every menu
 * page has its own photo. Decorative only: place it as the first child of a .sunset element.
 */
export type Scene = 'mountain' | 'palms' | 'beach-party' | 'road-trip' | 'surfer' | 'beach-huts' | 'penguins' | 'lighthouse' | 'festival';

const PHOTO: Record<Scene, PhotoKey> = {
  'beach-party': 'festival-dusk',
  'road-trip': 'sunset-picnic',
  surfer: 'surf-golden',
  'beach-huts': 'muizenberg-huts',
  penguins: 'boulders-penguins',
  lighthouse: 'camps-bay-palm',
  mountain: 'twelve-apostles',
  palms: 'umhlanga-pier',
  festival: 'festival',
};

export function SunsetScene({ scene = 'palms', priority = true }: { scene?: Scene; priority?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="banner-drift absolute -inset-[4%]">
        <Photo name={PHOTO[scene]} alt="" priority={priority} sizes="(min-width: 1024px) 1100px, 100vw" />
      </div>
      <div className="banner-wash absolute inset-0" />
      <div className="tribal-band absolute inset-x-0 bottom-0 h-[30px]" />
    </div>
  );
}
