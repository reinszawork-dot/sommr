import { Camper, CurlWave, DiscoBall, Frond, Hibiscus, Palm, Protea, Sparkle, Stamp, Sun, Surfboard, TableMountain } from '@/components/brand/Art';

/**
 * The art behind a banner (`.sunset` / <PageHeader>): a solid block of one brand colour with
 * that page's own screen-printed drawing. Every menu page has a different colour and drawing,
 * so the site reads like a set of posters from the same summer. Decorative only: place it as
 * the first child of a `.sunset` element and put `sceneTone(scene)` on that element so its
 * words get the right ink.
 */
export type Scene = 'mountain' | 'palms' | 'beach-party' | 'road-trip' | 'surfer' | 'beach-huts' | 'penguins' | 'lighthouse' | 'festival';

/** Light scenes take ink words; dark scenes take cream words with a pink and ink print shadow. */
const DARK: Record<Scene, boolean> = {
  'beach-party': true,
  'beach-huts': true,
  lighthouse: true,
  palms: true,
  festival: true,
  surfer: false,
  'road-trip': false,
  mountain: false,
  penguins: false,
};

const BG: Record<Scene, string> = {
  'beach-party': 'var(--color-sea-deep)',
  'beach-huts': 'var(--color-pink-deep)',
  lighthouse: 'var(--color-jungle-deep)',
  palms: 'var(--color-sea-deep)',
  festival: 'var(--color-sea-deep)',
  surfer: 'var(--color-lemon)',
  'road-trip': 'var(--color-sea)',
  mountain: 'var(--color-sea)',
  penguins: 'var(--color-coral)',
};

/** Classes for the banner element: the words' ink and the headline's print style. */
export function sceneTone(scene: Scene = 'palms'): string {
  return DARK[scene] ? 'scene-dark' : 'scene-light';
}

export function SunsetScene({ scene = 'palms' }: { scene?: Scene; priority?: boolean }) {
  return (
    <div className="scene pointer-events-none absolute inset-0 -z-10 overflow-hidden" style={{ background: BG[scene] }} aria-hidden="true">
      <div className="scene-dots absolute inset-0" />
      <div className="scene-art absolute inset-0">
        <SceneArt scene={scene} />
      </div>
    </div>
  );
}

/* Positions are percentages of the banner, so each drawing keeps its place from phone to desktop.
   On phones the drawing sits in the top half, above the words. */
function SceneArt({ scene }: { scene: Scene }) {
  switch (scene) {
    case 'beach-party':
    case 'festival':
      return (
        <>
          <Sun className="scene-rise absolute -right-[6%] top-[-30%] w-[46%] max-w-[420px] opacity-95 sm:right-[4%] sm:top-[-40%] sm:w-[34%]" stripe="var(--color-coral)" />
          <DiscoBall className="scene-swing absolute right-[30%] top-[-4%] w-[30%] max-w-[190px] sm:right-[33%] sm:w-[15%]" />
          <Hibiscus className="absolute -bottom-[2%] right-[2%] w-[40%] max-w-[300px] rotate-12 sm:-bottom-[12%] sm:w-[24%]" />
          <Frond className="absolute -left-[6%] -top-[12%] w-[34%] max-w-[260px] -scale-y-100 rotate-[200deg] opacity-90 sm:w-[18%]" fill="var(--color-jungle)" rib="var(--color-jungle-deep)" />
          <Sparkle className="art-twinkle absolute right-[48%] top-[16%] w-6 sm:w-8" />
          <Sparkle className="art-twinkle absolute right-[12%] top-[52%] w-5 [animation-delay:1.2s]" fill="var(--color-cream)" />
        </>
      );
    case 'surfer':
      return (
        <>
          <Sun className="scene-rise absolute right-[6%] top-[-28%] w-[44%] max-w-[380px] sm:right-[16%] sm:w-[30%]" disc="var(--color-coral)" rays="var(--color-cream)" />
          <CurlWave className="absolute -bottom-[4%] -right-[4%] w-[78%] max-w-[560px] sm:w-[46%]" />
          <Surfboard className="absolute right-[8%] top-[6%] h-[64%] rotate-[18deg] sm:right-[6%] sm:h-[78%]" board="var(--color-pink)" stripe="var(--color-sea-deep)" />
          <Surfboard className="absolute right-[22%] top-[2%] h-[60%] rotate-[4deg] sm:right-[14%] sm:h-[72%]" board="var(--color-sea-deep)" stripe="var(--color-lemon)" rail="var(--color-cream)" />
        </>
      );
    case 'road-trip':
      return (
        <>
          <Sun className="scene-rise absolute right-[10%] top-[-34%] w-[44%] max-w-[360px] sm:right-[22%] sm:w-[28%]" stripe="var(--color-pink)" />
          <TableMountain className="absolute bottom-[10%] right-0 w-[100%] max-w-[760px] sm:w-[62%]" back="var(--color-sea-deep)" front="var(--color-jungle)" />
          <Camper className="scene-drive absolute bottom-[4%] right-[6%] w-[58%] max-w-[380px] sm:right-[8%] sm:w-[30%]" body="var(--color-coral)" belt="var(--color-lemon)" />
          <Palm className="absolute -right-[6%] bottom-[2%] h-[78%] sm:right-[-1%] sm:h-[96%]" />
        </>
      );
    case 'beach-huts':
      return (
        <>
          <Sun className="scene-rise absolute right-[18%] top-[-30%] w-[42%] max-w-[340px] sm:w-[26%]" />
          <Palm className="absolute -right-[4%] bottom-0 h-[82%] sm:h-[104%]" leaf="var(--color-jungle)" leafBack="var(--color-jungle-deep)" />
          <Hibiscus className="absolute bottom-[-6%] right-[24%] w-[34%] max-w-[240px] -rotate-12 sm:right-[16%] sm:w-[18%]" petal="var(--color-lemon)" deep="var(--color-coral)" heart="var(--color-brick)" pollen="var(--color-cream)" />
          <Stamp className="absolute right-[44%] top-[8%] hidden w-[120px] -rotate-12 sm:block" text="KEEP THE GOOD BITS • SUMMER • " ink="var(--color-cream)" spin />
        </>
      );
    case 'lighthouse':
      return (
        <>
          <Sun className="scene-rise absolute right-[6%] top-[-50%] w-[50%] max-w-[260px]" />
          <Protea className="absolute -bottom-[10%] right-[4%] w-[30%] max-w-[180px] rotate-6" />
          <Frond className="absolute -right-[8%] top-[-20%] w-[34%] max-w-[200px] rotate-[100deg]" fill="var(--color-jungle)" rib="var(--color-sea)" />
        </>
      );
    case 'mountain':
      return (
        <>
          <Sun className="scene-rise absolute right-[14%] top-[-32%] w-[42%] max-w-[340px] sm:w-[26%]" stripe="var(--color-coral)" />
          <TableMountain className="absolute bottom-0 right-0 w-full max-w-[860px] sm:w-[70%]" back="var(--color-sea-deep)" front="var(--color-jungle)" />
          <Protea className="absolute bottom-[-4%] right-[6%] w-[26%] max-w-[170px] sm:w-[13%]" />
        </>
      );
    case 'penguins':
      // Profile: a coral beach-club wall with boards leaned up and a yellow hibiscus.
      return (
        <>
          <Sun className="scene-rise absolute -right-[8%] top-[-40%] w-[50%] max-w-[300px] sm:right-[6%] sm:w-[26%]" stripe="var(--color-pink-deep)" />
          <Surfboard className="scene-swing absolute -bottom-[6%] right-[30%] h-[82%] rotate-[14deg]" board="var(--color-sea)" stripe="var(--color-lemon)" />
          <Surfboard className="absolute -bottom-[10%] right-[18%] hidden h-[90%] rotate-[-8deg] sm:block" board="var(--color-lemon)" stripe="var(--color-pink-deep)" />
          <Hibiscus className="absolute -bottom-[16%] right-[2%] w-[34%] max-w-[200px] rotate-12 sm:w-[16%]" petal="var(--color-lemon)" deep="var(--color-brick)" heart="var(--color-pink-deep)" pollen="var(--color-cream)" />
        </>
      );
    case 'palms':
    default:
      return (
        <>
          <Sun className="scene-rise absolute right-[16%] top-[-34%] w-[44%] max-w-[360px] sm:w-[28%]" stripe="var(--color-pink)" />
          <Palm className="absolute -right-[6%] bottom-0 h-[86%] sm:right-[2%] sm:h-[104%]" />
          <Palm className="absolute bottom-0 right-[22%] hidden h-[70%] -scale-x-100 sm:block" leaf="var(--color-sea)" leafBack="var(--color-jungle)" />
          <Hibiscus className="absolute -bottom-[10%] right-[10%] w-[30%] max-w-[200px] sm:w-[14%]" />
        </>
      );
  }
}
