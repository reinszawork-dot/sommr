import type { Metadata, Viewport } from 'next';
import { Anton, Knewave, Mr_Dafoe, Schibsted_Grotesk } from 'next/font/google';
import { Suspense } from 'react';
import { SiteAnalytics } from '@/components/analytics/SiteAnalytics';
import { MOTION_BOOT_SCRIPT, MotionEffects } from '@/components/motion/MotionEffects';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { NavProgress } from '@/components/motion/NavProgress';
import { ArtDefs } from '@/components/brand/Art';
import { ConfirmProvider } from '@/components/ui/Confirm';
import { ToastProvider } from '@/components/ui/Toast';
import { env } from '@/server/env';
import './globals.css';

// One variable font file for every weight: headings and body share Schibsted Grotesk.
const schibsted = Schibsted_Grotesk({ subsets: ['latin'], variable: '--font-schibsted', display: 'swap' });
// Brush capitals for headlines and the wordmark (the .display class).
const knewave = Knewave({ subsets: ['latin'], weight: '400', variable: '--font-knewave', display: 'swap' });
// Condensed poster capitals for tickets, dates, labels and buttons (the .hand class).
const anton = Anton({ subsets: ['latin'], weight: '400', variable: '--font-anton', display: 'swap' });
// Sign-painter script for a few short flourishes (the .script class); never body text.
const dafoe = Mr_Dafoe({ subsets: ['latin'], weight: '400', variable: '--font-dafoe', display: 'swap' });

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
  themeColor: '#fff4df',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The boot script adds data-motion before React hydrates, hence suppressHydrationWarning.
    <html lang="en-ZA" className={`${schibsted.variable} ${knewave.variable} ${anton.variable} ${dafoe.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <ArtDefs />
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
