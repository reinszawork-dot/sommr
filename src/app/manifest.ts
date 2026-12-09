import type { MetadataRoute } from 'next';

/** Lets people add Somer to their home screen and open it full-screen, like a native app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Somer',
    short_name: 'Somer',
    description: 'Make this summer count: places, events and summer challenges across South Africa.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
