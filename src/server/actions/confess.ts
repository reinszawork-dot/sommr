'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { CITIES } from '@/lib/cities';
import { CONFESSION_MAX } from '@/lib/confessions';
import { clientIp, rateLimit, requireAdmin, sha256 } from '../auth';
import { query, sql } from '../db';

export interface ConfessState {
  error?: string;
  ok?: boolean;
}

const schema = z.object({
  body: z.string().trim().min(20, 'Tell us a bit more (at least 20 characters).').max(CONFESSION_MAX, `Keep it under ${CONFESSION_MAX} characters.`),
  city: z.string().refine((s) => s === '' || CITIES.some((c) => c.name === s), 'Choose a town from the list.'),
  rules: z.literal('on', { error: 'Please tick that you’ve followed the ground rules.' }),
});

/** Public, no sign-in. Stores only the text and an optional town. */
export async function submitConfessionAction(_: ConfessState, form: FormData): Promise<ConfessState> {
  // Honeypot: people never see this field; bots fill it. Pretend it worked.
  if (String(form.get('website') ?? '') !== '') return { ok: true };
  const parsed = schema.safeParse({ body: String(form.get('body') ?? ''), city: String(form.get('city') ?? ''), rules: form.get('rules') });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  // Hashed so the IP itself is never written down.
  if (!(await rateLimit(`confess:${sha256(await clientIp()).slice(0, 32)}`, 5, 3600))) {
    return { error: 'That’s a lot of confessions for one hour. Come back a bit later!' };
  }
  await query(sql`insert into confessions (body, city) values (${parsed.data.body}, ${parsed.data.city || null})`);
  return { ok: true };
}

export async function approveConfessionAction(id: string) {
  await requireAdmin();
  await query(sql`
    update confessions set status = 'approved', reviewed_at = now(),
      number = coalesce(number, (select coalesce(max(number), 0) + 1 from confessions))
    where id = ${id}`);
  revalidatePath('/admin/confessions');
  return { message: 'Approved. Download its post card below.' };
}

export async function rejectConfessionAction(id: string) {
  await requireAdmin();
  await query(sql`update confessions set status = 'rejected', number = null, reviewed_at = now() where id = ${id}`);
  revalidatePath('/admin/confessions');
  return { message: 'Rejected' };
}

export async function deleteConfessionAction(id: string) {
  await requireAdmin();
  await query(sql`delete from confessions where id = ${id}`);
  revalidatePath('/admin/confessions');
  return { message: 'Deleted' };
}
