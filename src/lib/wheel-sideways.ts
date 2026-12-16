import type { WheelEvent } from 'react';

/** A mouse wheel only scrolls up and down: turn it sideways on a row of chips that overflows. */
export function wheelSideways(e: WheelEvent<HTMLElement>) {
  const el = e.currentTarget;
  if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && el.scrollWidth > el.clientWidth) el.scrollBy({ left: e.deltaY });
}
