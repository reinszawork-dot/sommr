import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus, Route } from 'lucide-react';
import { Page } from '@/components/shell/AppShell';
import { CategoryIcon } from '@/components/ui/Icon';
import { EmptyState } from '@/components/ui/EmptyState';
import { inkOn } from '@/lib/colors';
import { MOODS } from '@/lib/moods';
import { SA_TZ, dateKey, saMidnight } from '@/lib/time';
import { requireUser } from '@/server/auth';
import { listPlans } from '@/server/services/plans';

export const metadata: Metadata = { title: 'Day plans' };

export default async function PlansPage() {
  const user = await requireUser({ next: '/plans' });
  const plans = await listPlans(user.id);
  const today = dateKey();

  return (
    <Page>
      <div className="day-intro">
        <div><p className="eyebrow">Day plans</p><h1>Make a day of it</h1></div>
        <Link href="/plans/new" className="btn btn-primary"><Plus size={17}/> New plan</Link>
      </div>
      <div className="day-route">
        {['Coffee stop','Something sweet','Sunset chairs'].map((label,i)=>(
          <Link key={label} href={['/moods/coffee-markets','/moods/beach-day','/moods/sundowners'][i]}>
            <span style={{backgroundImage:'url(/summer-deck/2-'+(i+1)+'.webp)'}}/>
            <div><small>{['Morning','Afternoon','Golden hour'][i]}</small><strong>{label}</strong></div>
            <span aria-hidden="true">↗</span>
          </Link>
        ))}
      </div>

      <section aria-labelledby="ideas" className="mb-10">
        <h2 id="ideas" className="display text-2xl">
          More day ideas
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
          <ul className="mt-4 grid gap-6 md:grid-cols-2">
            {plans.map((p, i) => {
              const past = p.plan_date != null && p.plan_date < today;
              const noon = p.plan_date ? new Date(saMidnight(p.plan_date).getTime() + 12 * 3_600_000) : null;
              const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-ZA', { ...o, timeZone: SA_TZ }).format(noon!);
              return (
                <li key={p.id}>
                  <Link
                    href={`/plans/${p.id}`}
                    className={`plan-ticket plan-ticket-link plan-ticket-dark ${past ? 'opacity-70' : ''}`}
                    style={{ '--pt-body':'#fff9f0','--pt-art':'url(/summer-deck/2-'+(i%3+1)+'.webp)','--pt-stub':'#ffb8b9' } as React.CSSProperties}
                  >
                    <span className="plan-stub">
                      {noon ? (
                        <>
                          <b>{fmt({ day: 'numeric', month: 'short' })}</b>
                          <small>{fmt({ weekday: 'short' })}</small>
                        </>
                      ) : (
                        <small>No day yet</small>
                      )}
                    </span>
                    <span className="plan-face !pb-4 !pr-4">
                      <span className="plan-name line-clamp-2">{p.title}</span>
                      <span className="plan-sub script">
                        {p.stop_count} stop{p.stop_count === 1 ? '' : 's'}
                        {p.summary[0]?.start_time ? `, from ${p.summary[0].start_time}` : ''}
                      </span>
                      {p.role === 'member' ? <span className="mt-1 text-sm font-semibold">{p.owner_name}’s plan</span> : p.member_count ? <span className="mt-1 text-sm font-semibold">{p.member_count} in</span> : null}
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
