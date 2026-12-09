import type { Metadata, Viewport } from 'next';
import { Geist, Instrument_Serif } from 'next/font/google';
import { Suspense } from 'react';
import { SiteAnalytics } from '@/components/analytics/SiteAnalytics';
import { MOTION_BOOT_SCRIPT, MotionEffects } from '@/components/motion/MotionEffects';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { NavProgress } from '@/components/motion/NavProgress';
import { ConfirmProvider } from '@/components/ui/Confirm';
import { ToastProvider } from '@/components/ui/Toast';
import { env } from '@/server/env';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' });
const instrument = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: 'Somer — Make this summer count', template: '%s · Somer' },
  description:
    'Somer helps South Africans make the most of summer: discover places and events, take on daily summer challenges and keep your best memories.',
  applicationName: 'Somer',
  // Lets pages give relative URLs for canonical links and preview images.
  metadataBase: new URL(env.APP_URL),
  openGraph: {
    type: 'website',
    siteName: 'Somer',
    locale: 'en_ZA',
    title: 'Somer — Make this summer count',
    description: 'Discover summer events and places across South Africa, take on summer challenges and keep your best memories.',
  },
  twitter: { card: 'summary_large_image' },
  appleWebApp: { capable: true, title: 'Somer', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#faf6ef',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The boot script adds data-motion before React hydrates, hence suppressHydrationWarning.
    <html lang="en-ZA" className={`${geist.variable} ${instrument.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <MotionProvider>
          <ToastProvider>
            <ConfirmProvider>{children}</ConfirmProvider>
          </ToastProvider>
        </MotionProvider>
        <MotionEffects />
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        <SiteAnalytics />
      </body>
    </html>
  );
}
