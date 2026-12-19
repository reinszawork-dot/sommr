'use client';

import Image from 'next/image';
import { useState } from 'react';

/** The event's own photos: one large, the rest as thumbnails that swap into the large spot. */
export function EventGallery({ photos, title }: { photos: string[]; title: string }) {
  const [active, setActive] = useState(0);
  const [broken, setBroken] = useState<string[]>([]);
  const shown = photos.filter((p) => !broken.includes(p));
  if (shown.length === 0) return null;
  const current = shown[Math.min(active, shown.length - 1)];
  let host: string | undefined;
  try {
    host = new URL(current).hostname.replace(/^www\./, '');
  } catch {
    // Local photos have no external attribution.
  }
  const drop = (src: string) => setBroken((b) => (b.includes(src) ? b : [...b, src]));
  return (
    <figure>
      <Image src={current} width={1200} height={675} sizes="(min-width: 768px) 720px, 100vw" priority alt={`${title}: photo ${shown.indexOf(current) + 1} of ${shown.length}`} onError={() => drop(current)} className="rounded-xl aspect-[16/9] h-auto w-full object-cover" />
      {shown.length > 1 ? (
        <div className="grid grid-cols-4 gap-2 p-2" role="group" aria-label="More photos">
          {shown.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-pressed={src === current}
              className={`overflow-hidden rounded-xl border-2 transition-[border-color,opacity] ${src === current ? 'border-[#ff87b2]' : 'border-transparent opacity-75 hover:opacity-100'}`}
            >
              <Image src={src} alt="" width={300} height={225} sizes="25vw" onError={() => drop(src)} className="aspect-[4/3] h-auto w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
      {host && <figcaption className="mt-2 text-xs text-ink-3">Photo: {host}</figcaption>}
    </figure>
  );
}
