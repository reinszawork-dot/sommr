// Shared with client components (the day planner), so it must not import server code.
/**
 * The painted ticket colourways (art in public/art/painted). Body colours come from each painting's
 * background, darkened where needed so cream words pass WCAG AA; the art fades into it. `scene` is the
 * wide painting behind the event page's poster.
 */
export const PAINTED = {
  lights: { art: '/art/painted/ticket-lights.webp', scene: '/art/painted/scene-lights.webp', body: '#004d54', ink: 'light', stub: 'var(--color-lemon)' },
  braai: { art: '/art/painted/ticket-braai.webp', scene: '/art/painted/scene-market.webp', body: '#fbcd6b', ink: 'dark', stub: 'var(--color-sea)' },
  wave: { art: '/art/painted/ticket-wave.webp', scene: '/art/painted/scene-beach.webp', body: '#0b7480', ink: 'light', stub: 'var(--color-cream)' },
  disco: { art: '/art/painted/ticket-disco.webp', scene: '/art/painted/scene-night.webp', body: '#c9412c', ink: 'light', stub: '#ffd6e5' },
  palm: { art: '/art/painted/ticket-palm.webp', scene: '/art/painted/scene-market.webp', body: '#fff2d0', ink: 'dark', stub: 'var(--color-coral)' },
  night: { art: '/art/painted/ticket-night.webp', scene: '/art/painted/scene-night.webp', body: '#3f1538', ink: 'light', stub: 'var(--color-pink)' },
  surf: { art: '/art/painted/ticket-surf.webp', scene: '/art/painted/scene-beach.webp', body: '#c41c5e', ink: 'light', stub: 'var(--color-lemon)' },
  protea: { art: '/art/painted/ticket-protea.webp', scene: '/art/painted/scene-outdoors.webp', body: '#056b5c', ink: 'light', stub: 'var(--color-cream)' },
} as const;
export type PaintedKind = keyof typeof PAINTED;
