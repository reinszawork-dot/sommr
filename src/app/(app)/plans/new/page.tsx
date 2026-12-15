import type { Metadata } from 'next';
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
      <PageHeader eyebrow="where to?" title="Plan a day" paint={{ name: 'plans', color: '#f16650', ink: true }} />
      <NewPlanForm date={nextSaturday()} lat={at.lat} lng={at.lng} mood={mood} near={city.name} />
    </Page>
  );
}
