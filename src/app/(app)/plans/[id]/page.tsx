import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Page } from '@/components/shell/AppShell';
import { PlanView } from '@/components/plans/PlanView';
import { nearestCity } from '@/lib/cities';
import { planSummary, planSun } from '@/lib/plans';
import { dateKey, formatDayNumber, formatMonthShort, formatWeekday, saMidnight } from '@/lib/time';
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

export default async function PlanPage({ params }: PageProps<'/plans/[id]'>) {
  const { id } = await params;
  const [plan, user, categories] = await Promise.all([getPlan(id), optionalUser(), getCategories('place')]);
  if (!plan) notFound();
  const isOwner = user?.id === plan.user_id;
  const isMember = !!user && plan.members.some((m) => m.user_id === user.id);
  const first = plan.stops.find((s) => s.lat != null && s.lng != null);
  const loc = userLocation(user);
  const anchor = first ? { lat: first.lat!, lng: first.lng! } : { lat: loc.lat, lng: loc.lng };
  const anchorLabel = first ? nearestCity(anchor.lat, anchor.lng).city.name : user ? 'you' : loc.city.name;
  const day = plan.plan_date ?? dateKey();
  const d = plan.plan_date ? saMidnight(plan.plan_date) : null;

  return (
    <Page>
      {user ? (
        <Link href="/plans" transitionTypes={['nav-back']} className="group mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-3 hover:text-ink">
          <ArrowLeft size={16} className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-x-1" aria-hidden="true" /> Day plans
        </Link>
      ) : null}
      <PlanView
        plan={{
          id: plan.id,
          title: plan.title,
          date: plan.plan_date,
          dateParts: d ? { weekday: formatWeekday(new Date(d.getTime() + 12 * 3_600_000)), day: formatDayNumber(new Date(d.getTime() + 12 * 3_600_000)), month: formatMonthShort(new Date(d.getTime() + 12 * 3_600_000)) } : null,
          ownerName: plan.owner_name,
          stops: plan.stops.map((s) => ({
            id: s.id,
            start_time: s.start_time,
            kind: s.kind,
            title: s.title,
            place_id: s.place_id,
            place_name: s.place_name,
            lat: s.lat,
            lng: s.lng,
          })),
          members: plan.members,
        }}
        viewer={{ signedIn: !!user, isOwner, isMember }}
        categories={categories.filter((c) => c.event_categories.length === 0).map((c) => ({ slug: c.slug, label: c.label, icon: c.icon, color: c.color }))}
        sun={planSun(day, anchor.lat, anchor.lng)}
        shareUrl={absoluteUrl(`/plans/${plan.id}`)}
        anchor={anchor}
        anchorLabel={anchorLabel}
      />
    </Page>
  );
}
