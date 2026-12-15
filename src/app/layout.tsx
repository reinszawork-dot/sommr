import type { Metadata, Viewport } from 'next';
import { Londrina_Solid, Luckiest_Guy, Pacifico, Schibsted_Grotesk } from 'next/font/google';
import { Suspense } from 'react';
import { SiteAnalytics } from '@/components/analytics/SiteAnalytics';
import { MOTION_BOOT_SCRIPT, MotionEffects } from '@/components/motion/MotionEffects';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { NavProgress } from '@/components/motion/NavProgress';
import { ConfirmProvider } from '@/components/ui/Confirm';
import { ToastProvider } from '@/components/ui/Toast';
import { env } from '@/server/env';
import './globals.css';

// One variable font file for every weight: headings and body share Schibsted Grotesk.
const schibsted = Schibsted_Grotesk({ subsets: ['latin'], variable: '--font-schibsted', display: 'swap' });
// Script for a few accent words on the sunset (the .script class); never body text.
const pacifico = Pacifico({ subsets: ['latin'], weight: '400', variable: '--font-pacifico', display: 'swap' });
// Festival poster headlines: bouncy chunky capitals (the .display class).
const luckiest = Luckiest_Guy({ subsets: ['latin'], weight: '400', variable: '--font-luckiest', display: 'swap' });
// Hand-painted letters for dates, stickers and torn-paper labels (the .hand class).
const londrina = Londrina_Solid({ subsets: ['latin'], weight: ['400', '900'], variable: '--font-londrina', display: 'swap' });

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
  themeColor: '#c9efe6',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The boot script adds data-motion before React hydrates, hence suppressHydrationWarning.
    <html lang="en-ZA" className={`${schibsted.variable} ${pacifico.variable} ${luckiest.variable} ${londrina.variable}`} suppressHydrationWarning>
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
