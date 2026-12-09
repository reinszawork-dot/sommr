'use client';

import type { AnchorHTMLAttributes } from 'react';
import type { AnalyticsEvent } from '@/lib/analytics';
import { track } from './track';

/** A plain link that also reports a click (ticket, calendar or directions) to Somer's statistics. */
export function TrackedLink({ event, eventId, onClick, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { event: AnalyticsEvent; eventId?: string }) {
  return (
    <a
      {...props}
      onClick={(e) => {
        track(event, { eventId });
        onClick?.(e);
      }}
    />
  );
}
