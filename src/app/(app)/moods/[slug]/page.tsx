import type { Metadata } from 'next';
import Link from 'next/link';
import { after } from 'next/server';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Map as MapIcon } from 'lucide-react';
import { CategoryDot, CategoryGlyph } from '@/components/common/CategoryGlyph';
import { Page } from '@/components/shell/AppShell';
import { CategoryIcon } from '@/components/ui/Icon';
import { Photo } from '@/components/ui/Photo';
import { MoodPlanForm } from '@/components/plans/MoodPlanForm';
import { inkOn } from '@/lib/colors';
import { MOODS, getMood } from '@/lib/moods';
import { nextSaturday, planSun, sundownerTime } from '@/lib/plans';
import { dateKey } from '@/lib/time';
import { optionalUser } from '@/server/auth';
import { nearbyPlaces } from '@/server/places/service';
import { SITE_NAME } from '@/server/seo';
import { getCategoryMap } from '@/server/services/categories';
import { userLocation } from '@/server/services/context';

export function generateStaticParams() {
  return MOODS.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: PageProps<'/moods/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const mood = getMood(slug);
  if (!mood) return { title: 'Ideas', robots: { index: false } };
  const url = `/moods/${mood.slug}`;
  return {
    title: mood.label,
    description: `${mood.blurb} Spots near you and a day plan to copy.`,
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_ZA', url, title: mood.label, description: mood.blurb },
  };
}

export default async function MoodPage({ params }: PageProps<'/moods/[slug]'>) {
  const { slug } = await params;
  const mood = getMood(slug);
  if (!mood) notFound();
  const user = await optionalUser();
  const loc = userLocation(user);
  const [cats, near] = await Promise.all([
    getCategoryMap(),
    nearbyPlaces({ lat: loc.lat, lng: loc.lng, categories: mood.categories, userId: user?.id ?? null, radiusKm: 15, limit: 10, defer: after }).catch(() => ({
      places: [],
    })),
  ]);
  const sun = planSun(dateKey(), loc.lat, loc.lng);
  const planDay = nextSaturday();
  const others = MOODS.filter((m) => m.slug !== mood.slug);

  return (
    <Page>
      <Link href="/explore" transitionTypes={['nav-back']} className="group mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-3 hover:text-ink">
        <ArrowLeft size={16} className="transition-transform duration-500 ease-[var(--ease-spring)] group-hover:-translate-x-1" aria-hidden="true" /> Explore
      </Link>

      <div className="mood-spread grid grid-cols-1 gap-10 lg:grid-cols-[1.05fr_1fr] lg:items-start">
        <div>
          <div className="relative aspect-[16/10] overflow-visible">
            <div className="relative h-full w-full overflow-hidden rounded-[22px]">
              <Photo name={mood.photo} priority sizes="(min-width: 1024px) 560px, 100vw" />
            </div>
            <span className="sticker absolute -bottom-3 left-4 shadow-[0_0_0_1.5px_#000]" style={{ background: mood.color, color: inkOn(mood.color) }}>
              Golden hour today from {sun.golden}
            </span>
          </div>
          <p className="eyebrow mt-8">Somer ideas</p>
          <h1 className="display wave-under mt-1 w-fit text-[2.6rem] leading-[1.02] sm:text-5xl">{mood.label}</h1>
          <p className="mt-4 max-w-prose text-[1.05rem] leading-relaxed text-ink-2">
            {mood.blurb} Sunset in {loc.city.name} today is at <mark className="mark">{sun.sunset}</mark>.
          </p>
          <Link href={`/explore`} className="btn btn-ghost mt-5">
            <MapIcon size={17} aria-hidden="true" /> See it all on the map
          </Link>
        </div>

        <div className="space-y-8">
          <section aria-labelledby="near">
            <h2 id="near" className="display text-2xl">
              Spots near {user ? 'you' : loc.city.name}
            </h2>
            {near.places.length ? (
              <ul className="mt-3 divide-y divide-line border-y border-line">
                {near.places.map((p) => {
                  const cat = cats.get(p.category_slug);
                  return (
                    <li key={p.id}>
                      <Link href={`/places/${p.id}`} className="flex items-center gap-3 py-3 transition-colors hover:bg-sand/60">
                        <CategoryGlyph category={cat} size={40} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{p.name}</span>
                          <span className="block truncate text-xs text-ink-3">
                            {[cat?.label, p.suburb ?? p.city, p.distance_km != null ? `${p.distance_km.toFixed(1)} km` : null].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        <ArrowRight size={16} className="shrink-0 text-ink-3" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="well mt-3 p-5 text-sm text-ink-3">
                We haven’t loaded places for this area yet. Open the map and move around {loc.city.name}: places fill in as you look.
              </p>
            )}
          </section>

          <section aria-labelledby="steal" className="relative rounded-[22px] bg-sea-soft p-5 sm:p-6">
            <span className="sticker absolute -top-3 right-5 bg-lemon text-ink shadow-[0_0_0_1.5px_#000]" style={{ rotate: '3deg' }}>
              {mood.plan.stops.length} stops
            </span>
            <p className="eyebrow">A plan to steal</p>
            <h2 id="steal" className="display mt-1 text-2xl">
              {mood.plan.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-2">{mood.plan.summary}</p>
            <ol className="mt-4 space-y-2">
              {mood.plan.stops.map((s, i) => {
                const cat = cats.get(s.kind);
                const time = s.time === 'sundowner' ? sundownerTime(planDay, loc.lat, loc.lng) : s.time;
                return (
                  <li key={i} className="flex items-center gap-3">
                    <CategoryDot category={cat} size={26} />
                    <mark className="mark">{time}</mark>
                    <span className="font-semibold">{s.title}</span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-xs text-ink-3">We fill each stop with a real place near you. You can change any of them after.</p>
            <div className="mt-4">
              <MoodPlanForm mood={mood.slug} date={planDay} lat={loc.lat} lng={loc.lng} />
            </div>
          </section>

          <section aria-labelledby="more">
            <h2 id="more" className="display text-xl">
              More ideas
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {others.map((m) => (
                <Link key={m.slug} href={`/moods/${m.slug}`} className="mood-chip" style={{ '--mood': m.color, '--mood-ink': inkOn(m.color) } as React.CSSProperties}>
                  <CategoryIcon name={m.icon} size={15} strokeWidth={2.2} />
                  {m.label}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </Page>
  );
}
