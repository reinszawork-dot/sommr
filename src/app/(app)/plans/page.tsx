import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, Route } from 'lucide-react';
import { CategoryDot } from '@/components/common/CategoryGlyph';
import { Page, PageHeader } from '@/components/shell/AppShell';
import { CategoryIcon } from '@/components/ui/Icon';
import { EmptyState } from '@/components/ui/EmptyState';
import { inkOn } from '@/lib/colors';
import { MOODS } from '@/lib/moods';
import { dateKey, formatShortDate, saMidnight } from '@/lib/time';
import { requireUser } from '@/server/auth';
import { getCategoryMap } from '@/server/services/categories';
import { listPlans } from '@/server/services/plans';

export const metadata: Metadata = { title: 'Day plans' };

export default async function PlansPage() {
  const user = await requireUser({ next: '/plans' });
  const [plans, cats] = await Promise.all([listPlans(user.id), getCategoryMap()]);
  const today = dateKey();
  const day = (d: string) => formatShortDate(new Date(saMidnight(d).getTime() + 12 * 3_600_000));

  return (
    <Page>
      <PageHeader
        scene="road-trip"
        eyebrow="Plans"
        title="Plan a day"
        actions={
          <Link href="/plans/new" className="btn btn-primary">
            <Plus size={17} aria-hidden="true" /> New plan
          </Link>
        }
      >
        Coffee in the morning, a braai at lunch, a cold one later and a spot for the sunset. Put it on the map and send it to the group.
      </PageHeader>

      <section aria-labelledby="ideas" className="mb-10">
        <h2 id="ideas" className="display text-2xl">
          Start from an idea
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <Link key={m.slug} href={`/moods/${m.slug}`} className="mood-chip" style={{ '--mood': m.color, '--mood-ink': inkOn(m.color) } as React.CSSProperties}>
              <CategoryIcon name={m.icon} size={15} strokeWidth={2.2} />
              {m.label}
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="mine">
        <h2 id="mine" className="display text-2xl">
          Your plans
        </h2>
        {plans.length ? (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {plans.map((p) => {
              const past = p.plan_date != null && p.plan_date < today;
              return (
                <li key={p.id}>
                  <Link href={`/plans/${p.id}`} className={`card card-hover flex h-full flex-col p-5 ${past ? 'opacity-70' : ''}`}>
                    <span className="flex items-center gap-2 text-xs font-semibold text-ink-3">
                      {p.plan_date ? <mark className="mark">{day(p.plan_date)}</mark> : <span>No day yet</span>}
                      {p.role === 'member' ? <span>· {p.owner_name}’s plan</span> : p.member_count ? <span>· {p.member_count} in</span> : null}
                    </span>
                    <span className="display mt-2 text-xl leading-tight">{p.title}</span>
                    <span className="mt-3 flex flex-wrap items-center gap-1.5">
                      {p.summary.slice(0, 6).map((s, i) => (
                        <span key={i} title={s.title}>
                          <CategoryDot category={cats.get(s.kind ?? '')} size={22} />
                        </span>
                      ))}
                      <span className="ml-1 text-xs text-ink-3">
                        {p.stop_count} stop{p.stop_count === 1 ? '' : 's'}
                        {p.summary[0]?.start_time ? ` · from ${p.summary[0].start_time}` : ''}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="card mt-4">
            <EmptyState icon={Route} title="No plans yet" action={<Link href="/plans/new" className="btn btn-primary">Plan your first day</Link>}>
              Make one, or start from an idea above. Friends you send it to can say they’re in.
            </EmptyState>
          </div>
        )}
      </section>
    </Page>
  );
}
