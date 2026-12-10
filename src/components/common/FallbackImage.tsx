'use client';

import Image, { type ImageProps } from 'next/image';
import { useState, type ReactNode } from 'react';

/** next/image that shows `fallback` instead of a broken picture when the source can't be loaded
 * (e.g. Quicket's CDN blocks Vercel's image resizer with a 403, which surfaces as a 502). */
export function FallbackImage({ fallback = null, ...props }: ImageProps & { fallback?: ReactNode }) {
  const [broken, setBroken] = useState(false);
  return broken ? fallback : <Image {...props} onError={() => setBroken(true)} />;
}
