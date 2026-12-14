import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PlanView } from '@/components/plans/PlanView';
import { planSummary, planSun } from '@/lib/plans';
import { SA_TZ, saMidnight } from '@/lib/time';
import { optionalUser } from '@/server/auth';
import { SITE_NAME, absoluteUrl } from '@/server/seo';
import { getCategories } from '@/server/services/categories';
import { userLocation } from '@/server/services/context';
import { getPlan } from '@/server/services/plans';

/** Shared plans open for anyone with the link, but stay out of search engines. */
export async function generateMetadata({ params }: PageProps<'/plans/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const plan = await getPlan(id);
  if (!plan) return { title: 'Day plan', robots: { index: false, follow: false } };
  const description = planSummary(plan.stops) || `A day plan by ${plan.owner_name} on Somer.`;
  return {
    title: plan.title,
    description,
    robots: { index: false, follow: false },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_ZA', url: `/plans/${plan.id}`, title: `${plan.title} · ${plan.owner_name}’s day plan`, description },
    twitter: { card: 'summary_large_image', title: plan.title, description },
  };
}

export default async function PlanPage({ params, searchParams }: PageProps<'/plans/[id]'>) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [plan, user, categories] = await Promise.all([getPlan(id), optionalUser(), getCategories()]);
  if (!plan) notFound();
  const isOwner = user?.id === plan.user_id;
  const isMember = !!user && plan.members.some((m) => m.user_id === user.id);
  const first = plan.stops.find((s) => s.lat != null && s.lng != null);
  const loc = userLocation(user);
  // A new empty plan opens on the part of the map it was started from.
  const from = { lat: Number(sp.lat), lng: Number(sp.lng) };
  const started = from.lat < -20 && from.lat > -36 && from.lng > 15 && from.lng < 34;
  const anchor = first ? { lat: first.lat!, lng: first.lng! } : started ? from : { lat: loc.lat, lng: loc.lng };
  const noon = plan.plan_date ? new Date(saMidnight(plan.plan_date).getTime() + 12 * 3_600_000) : null;
  const lite = (c: (typeof categories)[number]) => ({ slug: c.slug, label: c.label, icon: c.icon, color: c.color });

  return (
    <PlanView
      key={plan.id}
      plan={{
        id: plan.id,
        title: plan.title,
        date: plan.plan_date,
        dayLabel: noon ? new Intl.DateTimeFormat('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', timeZone: SA_TZ }).format(noon).replace(',', '') : null,
        ownerName: plan.owner_name,
        maxLeg: plan.max_leg_minutes,
        stops: plan.stops,
        members: plan.members,
      }}
      viewer={{ signedIn: !!user, isOwner, isMember }}
      categories={categories.map(lite)}
      kinds={categories.filter((c) => c.kind === 'place' && c.event_categories.length === 0).map(lite)}
      sun={plan.plan_date ? planSun(plan.plan_date, anchor.lat, anchor.lng) : null}
      shareUrl={absoluteUrl(`/plans/${plan.id}`)}
      anchor={anchor}
    />
  );
}
