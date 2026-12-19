import { version as mapVersion } from 'maplibre-gl/package.json';
import type { NextConfig } from 'next';
import { fileURLToPath } from 'node:url';

// This app lives in a subfolder of the NextWave repo; keep Next scoped to it.
const root = fileURLToPath(new URL('.', import.meta.url));

// Content Security Policy: everything is self-hosted except the open map tiles.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://tiles.openfreemap.org",
  "worker-src 'self' blob:",
  "child-src 'self' blob:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

// Once the site has its own domain (APP_URL set to e.g. https://mysomer.co.za), send visitors
// who still use the old Vercel address there. /api/* is left alone so the owner's research
// agents and cron keep working on either address. Preview deployments are not affected.
const OLD_HOSTS = ['sommr.vercel.app'];
const canonical = (() => {
  try {
    return process.env.APP_URL ? new URL(process.env.APP_URL) : null;
  } catch {
    return null;
  }
})();
const redirectOldHosts =
  canonical && canonical.protocol === 'https:' && !OLD_HOSTS.includes(canonical.host) ? canonical.origin : null;

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_MAP_VERSION: mapVersion },
  turbopack: { root },
  outputFileTracingRoot: root,
  // Link-preview cards read their fonts and the site card's photo from disk.
  outputFileTracingIncludes: { '/**/opengraph-image*': ['./src/assets/fonts/*.ttf', './public/photos/clifton-beach.jpg'] },
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  experimental: {
    serverActions: { bodySizeLimit: '8mb' },
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    // Event photos come from many ticketing and organiser sites; Next resizes them for phones.
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
    minimumCacheTTL: 2592000, // 30 days, so each photo is resized once (saves the Vercel image allowance)
  },
  poweredByHeader: false,
  async redirects() {
    if (!redirectOldHosts) return [];
    return OLD_HOSTS.map((host) => ({
      source: '/:path((?!api/).*)',
      has: [{ type: 'host' as const, value: host }],
      destination: `${redirectOldHosts}/:path`,
      permanent: true,
    }));
  },
  async headers() {
    return [
      {
        source: '/vendor/maplibre-gl-:version.mjs',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/summer-deck/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, stale-while-revalidate=86400' }],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(self), microphone=()' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ];
  },
};

export default nextConfig;
