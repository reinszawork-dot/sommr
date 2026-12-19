import { DeskTitle } from '@/components/admin/DeskTitle';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Segmented } from '@/components/ui/Segmented';
import { formatDateWithYear, formatShortDate, saMidnight } from '@/lib/time';
import { getInsights } from '@/server/analytics';

export const metadata: Metadata = { title: 'Insights' };

const RANGES = [7, 30, 90] as const;
const nf = new Intl.NumberFormat('en-ZA');
const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : '–');
const dayLabel = (key: string) => formatShortDate(new Date(saMidnight(key).getTime() + 12 * 3_600_000));

function Tile({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <div className="card px-5 py-4">
      <p className="eyebrow">{label}</p>
      <p className="display mt-1 text-4xl tabular-nums">{typeof value === 'number' ? nf.format(value) : value}</p>
      {note ? <p className="mt-1 text-xs text-ink-3">{note}</p> : null}
    </div>
  );
}

/** Simple vertical bar chart (server-rendered) with an accessible data table behind it. */
function BarChart({ data, caption, unit }: { data: { key: string; label: string; value: number }[]; caption: string; unit: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const dense = data.length > 14;
  return (
    <figure>
      <div className="flex h-44 items-end gap-[3px]" aria-hidden="true">
        {data.map((d) => (
          <div key={d.key} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.label}: ${nf.format(d.value)} ${unit}`}>
            <div
              className="w-full rounded-t-[5px] bg-sea transition-colors group-hover:bg-sea-deep"
              style={{ height: d.value ? `${Math.max(3, (d.value / max) * 100)}%` : '2px', opacity: d.value ? 1 : 0.35 }}
            />
            {!dense ? <span className="mt-1 block text-center text-[0.65rem] font-medium tabular-nums text-ink-2">{d.value || ''}</span> : null}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-ink-3" aria-hidden="true">
        <span>{data[0]?.label}</span>
        <span>{dense ? `Peak ${nf.format(Math.max(0, ...data.map((d) => d.value)))}` : ''}</span>
        <span>{data.at(-1)?.label}</span>
      </div>
      <figcaption className="sr-only">{caption}</figcaption>
      <div className="sr-only"><table>
        <caption>{caption}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th scope="row">{d.label}</th>
              <td>
                {d.value} {unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </figure>
  );
}

function Share({ rows }: { rows: { label: string; value: number }[] }) {
  const total = rows.reduce((s, r) => s + r.value, 0);
  if (!total) return <p className="text-sm text-ink-3">No visits recorded yet.</p>;
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <div className="flex justify-between gap-3">
            <span className="truncate font-medium">{r.label}</span>
            <span className="tabular-nums text-ink-3">
              {nf.format(r.value)} · {pct(r.value, total)}
            </span>
          </div>
          <div className="mt-1 h-1.5 rounded-full bg-sand-2" aria-hidden="true">
            <div className="h-full rounded-full bg-sun" style={{ width: `${(r.value / total) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function InsightsPage({ searchParams }: PageProps<'/admin/insights'>) {
  const { days: raw } = await searchParams;
  const days = RANGES.find((r) => String(r) === raw) ?? 30;
  const ins = await getInsights(days);
  const t = ins.totals;
  const funnel = [
    { label: 'Visitors', value: t.visitors, note: 'Unique per day, added up' },
    { label: 'Signed up', value: t.signups, note: `${pct(t.signups, t.visitors)} of visitors` },
    { label: 'Finished onboarding', value: t.onboarded, note: `${pct(t.onboarded, t.signups)} of sign-ups` },
  ];
  const funnelMax = Math.max(1, t.visitors, t.signups);

  return (
    <div data-desk="insights" className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <DeskTitle section="Audience" photo="waves-aerial">Insights</DeskTitle>
          <p className="mt-2 max-w-xl text-ink-3">
            Who visits Somer and what they do. Counted without cookies; admins and bots are left out.
            {ins.firstRecorded ? ` Recording since ${formatDateWithYear(ins.firstRecorded)}.` : ' Nothing recorded yet: numbers appear as people visit.'}
          </p>
        </div>
        <Segmented
          id="insights-range"
          label="Time range"
          value={String(days)}
          items={RANGES.map((r) => ({ value: String(r), label: `${r} days`, href: `/admin/insights?days=${r}` }))}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Tile label="Visitors" value={t.visitors} note={`Last ${days} days`} />
        <Tile label="Page views" value={t.views} />
        <Tile label="New members" value={t.signups} />
        <Tile label="Active this week" value={ins.activeThisWeek} note="Members, last 7 days" />
        <Tile label="Ticket clicks" value={t.ticketClicks} />
        <Tile label="Saves · shares" value={`${nf.format(t.saves)} · ${nf.format(t.shares)}`} />
      </div>

      <section className="card p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="display text-3xl">Daily visitors</h2>
          <p className="text-sm text-ink-3">Unique visitors per day (SAST)</p>
        </div>
        <BarChart
          caption={`Unique visitors per day, last ${days} days`}
          unit="visitors"
          data={ins.daily.map((d) => ({ key: d.day, label: dayLabel(d.day), value: d.visitors }))}
        />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="display mb-5 text-3xl">From visitor to member</h2>
          <ol className="space-y-4">
            {funnel.map((f, i) => (
              <li key={f.label}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">
                    {i + 1}. {f.label}
                  </span>
                  <span className="text-ink-3">
                    <span className="font-semibold tabular-nums text-ink">{nf.format(f.value)}</span> · {f.note}
                  </span>
                </div>
                <div className="mt-1.5 h-3 rounded-full bg-sand-2" aria-hidden="true">
                  <div className="h-full rounded-full bg-sun" style={{ width: `${f.value ? Math.max(1.5, (f.value / funnelMax) * 100) : 0}%` }} />
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-xs leading-relaxed text-ink-3">
            Sign-ups and onboarding come from accounts created in this period. A person who visits on three days counts as three visitors.
          </p>
        </section>

        <section className="card p-6">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="display text-3xl">Weekly active members</h2>
            <p className="text-sm text-ink-3">Signed-in members who used Somer, per week</p>
          </div>
          <BarChart
            caption="Weekly active members, last 8 weeks (weeks start on Monday)"
            unit="members"
            data={ins.weeklyActive.map((w) => ({ key: w.week, label: `Wk of ${dayLabel(w.week)}`, value: w.members }))}
          />
        </section>
      </div>

      <section>
        <h2 className="display mb-4 text-3xl">Top events</h2>
        {ins.topEvents.length ? (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-3">
                  <th scope="col" className="px-5 py-3 font-semibold">Event</th>
                  <th scope="col" className="px-3 py-3 text-right font-semibold">Ticket clicks</th>
                  <th scope="col" className="px-3 py-3 text-right font-semibold">Views</th>
                  <th scope="col" className="px-3 py-3 text-right font-semibold">Saves</th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">Shares</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ins.topEvents.map((e) => (
                  <tr key={e.id}>
                    <td className="px-5 py-3">
                      <Link href={`/events/${e.id}`} className="font-medium hover:underline">
                        {e.title}
                      </Link>
                      <span className="block text-xs text-ink-3">{formatShortDate(e.starts_at)}</span>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular-nums">{e.ticket_clicks}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{e.views}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{e.saves}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{e.shares}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="card px-5 py-4 text-sm text-ink-3">No event views or ticket clicks in this period yet.</p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="card p-6">
          <h2 className="display mb-4 text-2xl">Where visitors come from</h2>
          <Share rows={ins.referrers.map((r) => ({ label: r.host, value: r.visitors }))} />
        </section>
        <section className="card p-6">
          <h2 className="display mb-4 text-2xl">Most viewed pages</h2>
          <Share rows={ins.topPages.map((p) => ({ label: p.path, value: p.views }))} />
        </section>
        <section className="card p-6">
          <h2 className="display mb-4 text-2xl">Devices</h2>
          <Share rows={ins.devices.map((d) => ({ label: d.device[0].toUpperCase() + d.device.slice(1), value: d.visitors }))} />
        </section>
      </div>

      <p className="text-xs leading-relaxed text-ink-3">
        Visitors are counted with a one-way code made from a daily random key, so nobody can be followed from one day to the next and no IP
        address is stored. Browsers that send “Do Not Track” or Global Privacy Control are not counted. Vercel Web Analytics (in the Vercel
        dashboard) also counts visits, including countries and Web Vitals.
      </p>
    </div>
  );
}
