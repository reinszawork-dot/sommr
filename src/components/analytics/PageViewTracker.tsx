'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { track } from './track';

/** Counts one page view per route change. The referrer is sent only with the first view of a visit. */
export function PageViewTracker() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (!pathname) return;
    track('page_view', { path: pathname, referrer: first.current ? document.referrer || undefined : undefined });
    first.current = false;
  }, [pathname]);
  return null;
}
