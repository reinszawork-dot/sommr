import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Page, PageHeader } from '@/components/shell/AppShell';
import { NewPlanForm } from '@/components/plans/NewPlanForm';
import { nearestCity } from '@/lib/cities';
import { getMood } from '@/lib/moods';
import { nextSaturday } from '@/lib/plans';
import { requireUser } from '@/server/auth';
import { userLocation } from '@/server/services/context';

export const metadata: Metadata = { title: 'New day plan' };

export default async function NewPlanPage({ searchParams }: PageProps<'/plans/new'>) {
  const sp = await searchParams;
  const user = await requireUser({ next: '/plans/new' });
  const lat = Number(sp.lat);
  const lng = Number(sp.lng);
  const fromMap = Number.isFinite(lat) && Number.isFinite(lng) && lat < -20 && lat > -36 && lng > 15 && lng < 34;
  const loc = userLocation(user);
  const at = fromMap ? { lat, lng } : { lat: loc.lat, lng: loc.lng };
  const { city } = nearestCity(at.lat, at.lng);
  const mood = getMood(typeof sp.mood === 'string' ? sp.mood : null)?.slug ?? (city.coastal ? 'beach-day' : 'braai-day');
  return (
    <Page>
      <Link href="/plans" transitionTypes={['nav-back']} className="group mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-3 hover:text-ink">
        <ArrowLeft size={16} className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-x-1" aria-hidden="true" /> Day plans
      </Link>
      <PageHeader eyebrow="Where to?" title="Plan a day" mountain={city.slug === 'cape-town'} />
      <NewPlanForm date={nextSaturday()} lat={at.lat} lng={at.lng} mood={mood} near={city.name} />
    </Page>
  );
}
