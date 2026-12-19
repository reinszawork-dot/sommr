'use client';

import { usePathname } from 'next/navigation';
import { Photo } from '@/components/ui/Photo';
import { WordReveal } from '@/components/motion/WordReveal';

const scenes = {
  '/login': ['camps-bay', 'Camps Bay', 'Back to the coast.'],
  '/register': ['blyde-canyon', 'Blyde River Canyon', 'Take the long way home.'],
  '/forgot-password': ['durban-pier', 'Durban', 'Out past the breakers.'],
  '/reset-password': ['blouberg-sunset', 'Blouberg', 'A fresh start.'],
} as const;

export function AccessPhoto() {
  const path = usePathname();
  const [photo, place, caption] = scenes[path as keyof typeof scenes] ?? scenes['/login'];
  return (
    <div key={photo} className="access-photo relative overflow-hidden" data-scene={photo}>
      <Photo name={photo} priority sizes="(min-width:1024px) 52vw, 100vw" />
      <div className="access-caption">
        <p>{place} · South Africa</p>
        <strong><WordReveal delay={60}>{caption}</WordReveal></strong>
      </div>
    </div>
  );
}
