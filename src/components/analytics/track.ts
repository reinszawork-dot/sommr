'use client';

import type { AnalyticsEvent } from '@/lib/analytics';

/** True when the browser asks not to be tracked (Global Privacy Control or Do Not Track). */
function optedOut(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  return n.globalPrivacyControl === true || n.doNotTrack === '1';
}

/**
 * Report a usage event to Somer's own cookie-free statistics. Fire-and-forget:
 * uses sendBeacon so it survives the page unloading (e.g. a ticket link opening).
 */
export function track(name: AnalyticsEvent, data: { path?: string; eventId?: string; referrer?: string } = {}) {
  try {
    if (typeof window === 'undefined' || optedOut()) return;
    const body = JSON.stringify({ name, path: data.path ?? window.location.pathname, eventId: data.eventId, referrer: data.referrer });
    const blob = new Blob([body], { type: 'application/json' });
    if (!navigator.sendBeacon?.('/api/t', blob)) {
      void fetch('/api/t', { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {});
    }
  } catch {
    /* statistics must never break the app */
  }
}
