'use client';

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next';
import { PageViewTracker } from './PageViewTracker';

// Vercel Web Analytics is cookie-free too. Leave out the admin area and strip query strings
// (they can hold emails or reset tokens) before anything is sent.
function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) return null;
  return { ...event, url: url.origin + url.pathname };
}

/** Both statistics trackers: Vercel Web Analytics and Somer's own first-party log. */
export function SiteAnalytics() {
  return (
    <>
      {/* Only in production builds: in development the package loads a debug script from Vercel's CDN, which the CSP blocks. */}
      {process.env.NODE_ENV === 'production' ? <Analytics beforeSend={beforeSend} /> : null}
      <PageViewTracker />
    </>
  );
}
