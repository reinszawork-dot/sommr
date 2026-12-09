import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/server/seo';

/** /robots.txt — public discovery pages are open to crawlers; accounts, admin and APIs are not. */
export default function robots(): MetadataRoute.Robots {
  // Keep preview deployments out of search results; only production is indexed.
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/events/', '/places/', '/whats-on', '/explore', '/organisers', '/privacy', '/terms'],
      disallow: ['/admin', '/api/', '/my-summer', '/profile', '/submit', '/onboarding', '/challenges', '/login', '/register', '/forgot-password', '/reset-password'],
    },
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
