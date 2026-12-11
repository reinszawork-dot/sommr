import type { MetadataRoute } from 'next';
import { EVENT_CITIES } from '@/lib/cities';
import { MOODS } from '@/lib/moods';
import { absoluteUrl, sitemapEvents, sitemapPlaces, xmlEscape } from '@/server/seo';

// Built from the database on request (and cached briefly), never at build time.
export const dynamic = 'force-dynamic';

/** /sitemap.xml — the public pages Google should know about, events first. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, places] = await Promise.all([sitemapEvents(), sitemapPlaces()]);
  const entries: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), changeFrequency: 'daily', priority: 1 },
    { url: absoluteUrl('/whats-on'), changeFrequency: 'daily', priority: 0.9 },
    ...EVENT_CITIES.map((c) => ({ url: absoluteUrl(`/this-weekend/${c.slug}`), changeFrequency: 'daily' as const, priority: 0.9 })),
    ...MOODS.map((m) => ({ url: absoluteUrl(`/moods/${m.slug}`), changeFrequency: 'weekly' as const, priority: 0.6 })),
    { url: absoluteUrl('/organisers'), changeFrequency: 'monthly', priority: 0.4 },
    { url: absoluteUrl('/confess'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/privacy'), changeFrequency: 'yearly', priority: 0.1 },
    { url: absoluteUrl('/terms'), changeFrequency: 'yearly', priority: 0.1 },
    ...events.map((e) => ({
      url: absoluteUrl(`/events/${e.id}`),
      lastModified: e.updated_at,
      changeFrequency: 'daily' as const,
      priority: 0.8,
      ...(e.image_url ? { images: [absoluteUrl(e.image_url)] } : {}),
    })),
    ...places.map((p) => ({
      url: absoluteUrl(`/places/${p.id}`),
      lastModified: p.updated_at,
      changeFrequency: 'weekly' as const,
      priority: 0.5,
    })),
  ];
  // Next writes these URLs into the XML unescaped; escape them so one "&" can't break the file.
  return entries.map((e) => ({ ...e, url: xmlEscape(e.url), ...(e.images ? { images: e.images.map(xmlEscape) } : {}) }));
}
