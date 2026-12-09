'use client';

import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { PageViewTracker } from './PageViewTracker';

// Vercel Web Analytics is cookie-free too. Leave out the admin area and strip query strings
// (they can hold emails or reset tokens) before anything is sent.
function beforeSend<E extends { url: string }>(event: E): E | null {
  const url = new URL(event.url);
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) return null;
  return { ...event, url: url.origin + url.pathname };
}

/**
 * The statistics trackers: Vercel Web Analytics, Vercel Speed Insights (real
 * loading-speed scores from visitors' phones) and Somer's own first-party log.
 */
export function SiteAnalytics() {
  return (
    <>
      {/* Only in production builds: in development the package loads a debug script from Vercel's CDN, which the CSP blocks. */}
      {process.env.NODE_ENV === 'production' ? (
        <>
          <Analytics beforeSend={beforeSend} />
          <SpeedInsights beforeSend={beforeSend} />
        </>
      ) : null}
      <PageViewTracker />
    </>
  );
}
