import { DeskTitle } from '@/components/admin/DeskTitle';
import type { Metadata } from 'next';
import { Check, Download, Trash2, X } from 'lucide-react';
import { ActionButton } from '@/components/admin/ActionButton';
import { confessionFlags } from '@/lib/confessions';
import { timeAgo } from '@/lib/time';
import { approveConfessionAction, deleteConfessionAction, rejectConfessionAction } from '@/server/actions/confess';
import { query, sql } from '@/server/db';

export const metadata: Metadata = { title: 'Confessions' };

type Row = { id: string; body: string; city: string | null; number: number | null; created_at: Date };

const caption = (c: Row) =>
  `Somer Confession No. ${c.number} 👀\n\nGot one? Confess yours anonymously at mysomer.co.za/confess (link in bio)\n\n#SomerConfessions #confessionza #summer #southafrica #mysomer`;

export default async function ConfessionsPage() {
  const [pending, approved] = await Promise.all([
    query<Row>(sql`select id, body, city, number, created_at from confessions where status = 'pending' order by created_at`),
    query<Row>(sql`select id, body, city, number, created_at from confessions where status = 'approved' order by number desc limit 30`),
  ]);
  return (
    <div data-desk="confessions" className="space-y-10">
      <div>
        <DeskTitle section="Moderation" photo="beach-sunset">Confessions</DeskTitle>
        <p className="mt-2 max-w-2xl text-sm text-ink-3">
          Anonymous summer stories sent through <a href="/confess" className="link">/confess</a>. Approve the good ones, then download the post card and
          post it on Instagram yourself. Reject anything with names, tags, or anything illegal, explicit or cruel.
        </p>
      </div>
      <section>
        <h2 className="display mb-3 text-3xl">Waiting ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="card px-5 py-6 text-sm text-ink-3">No confessions waiting. Share mysomer.co.za/confess to get some.</p>
        ) : (
          <ul className="space-y-3">
            {pending.map((c) => {
              const flags = confessionFlags(c.body);
              return (
                <li key={c.id} className="card flex flex-wrap items-start gap-4 p-5">
                  <div className="min-w-0 flex-1">
                    <p className="whitespace-pre-wrap text-ink">{c.body}</p>
                    <p className="mt-2 text-xs text-ink-3">{[c.city, timeAgo(c.created_at)].filter(Boolean).join(' · ')}</p>
                    {flags.length ? <p className="mt-1 text-xs font-semibold text-danger">Check: has {flags.join(', ')}</p> : null}
                  </div>
                  <div className="flex gap-2">
                    <ActionButton action={rejectConfessionAction.bind(null, c.id)} className="btn btn-danger btn-sm"><X size={14} aria-hidden="true" /> Reject</ActionButton>
                    <ActionButton action={approveConfessionAction.bind(null, c.id)} className="btn btn-primary btn-sm"><Check size={14} aria-hidden="true" /> Approve</ActionButton>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section>
        <h2 className="display mb-3 text-3xl">Approved ({approved.length})</h2>
        {approved.length === 0 ? (
          <p className="card px-5 py-6 text-sm text-ink-3">Approved confessions show up here with their post card.</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {approved.map((c) => (
              <li key={c.id} className="card flex flex-col gap-3 p-4">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin-only generated image */}
                <img src={`/admin/confessions/${c.id}/card`} alt={`Post card for confession number ${c.number}`} width={1080} height={1350} loading="lazy" className="h-auto w-full rounded-2xl border border-line" />
                <label className="text-xs font-semibold text-ink-3" htmlFor={`cap-${c.id}`}>Caption</label>
                <textarea id={`cap-${c.id}`} readOnly rows={4} className="textarea select-all text-xs" defaultValue={caption(c)} />
                <div className="flex flex-wrap gap-2">
                  <a href={`/admin/confessions/${c.id}/card?download=1`} className="btn btn-primary btn-sm" download>
                    <Download size={14} aria-hidden="true" /> Post card
                  </a>
                  <ActionButton action={deleteConfessionAction.bind(null, c.id)} confirm="Delete this confession for good?">
                    <Trash2 size={14} aria-hidden="true" /> Delete
                  </ActionButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
