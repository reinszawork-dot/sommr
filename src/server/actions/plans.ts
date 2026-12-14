'use server';

import { after } from 'next/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { MAX_STOPS } from '@/lib/planner';
import { TIME_RE, nextSaturday } from '@/lib/plans';
import { requireUser } from '../auth';
import { UserError } from '../errors';
import { userLocation } from '../services/context';
import {
  addToPlan,
  copyPlan,
  createPlan,
  createPlanFromMood,
  deletePlan,
  getPlan,
  joinPlan,
  reshufflePlan,
  saveStops,
  updatePlan,
  type StopRow,
} from '../services/plans';

export type PlanResult<T = object> = ({ ok: true } & T) | { ok: false; error: string };

const uuid = z.uuid();
const title = z.string().trim().min(1, 'Give it a name').max(80, 'Keep the name under 80 characters');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
const time = z.string().regex(TIME_RE).nullable();

function fail(err: unknown): { ok: false; error: string } {
  if (err instanceof UserError) return { ok: false, error: err.message };
  if (err instanceof z.ZodError) return { ok: false, error: err.issues[0]?.message ?? 'That request wasn’t valid.' };
  if (err instanceof Error && 'digest' in err && String((err as { digest?: string }).digest).startsWith('NEXT_REDIRECT')) throw err;
  console.error('[plans]', err);
  return { ok: false, error: 'Something went wrong. Please try again.' };
}

const refresh = (id: string) => {
  revalidatePath(`/plans/${id}`);
  revalidatePath('/plans');
};

export interface NewPlanState {
  error?: string;
}

/** The "Plan a day" form: blank, or started from a mood's template near the person. */
export async function createPlanAction(_: NewPlanState, form: FormData): Promise<NewPlanState> {
  const user = await requireUser();
  let id: string;
  try {
    const planDate = date.parse(String(form.get('date') ?? '') || null);
    const mood = String(form.get('mood') ?? '');
    const lat = Number(form.get('lat'));
    const lng = Number(form.get('lng'));
    const home = userLocation(user);
    const near = Number.isFinite(lat) && Number.isFinite(lng) && lat < -20 && lat > -36 && lng > 15 && lng < 34 && form.get('lat') ? { lat, lng } : home;
    const start = time.parse(String(form.get('start') ?? '') || null);
    const maxLeg = z.coerce.number().int().min(5).max(180).nullable().parse(form.get('maxLeg') || null);
    if (mood && form.get('empty') !== '1') {
      id = await createPlanFromMood(user.id, { mood, planDate: planDate ?? nextSaturday(), near, start, maxLeg }, { defer: after });
    } else {
      id = await createPlan(user.id, { title: title.parse(form.get('title')), planDate, maxLeg });
    }
  } catch (err) {
    return { error: fail(err).error };
  }
  revalidatePath('/plans');
  // An empty plan opens on the map where the person wanted it.
  const at = form.get('empty') === '1' && form.get('lat') ? `?lat=${Number(form.get('lat'))}&lng=${Number(form.get('lng'))}` : '';
  redirect(`/plans/${id}${at}`);
}

export async function updatePlanAction(planId: string, input: { title: string; date: string | null }): Promise<PlanResult> {
  try {
    const user = await requireUser();
    await updatePlan(uuid.parse(planId), user.id, { title: title.parse(input.title), planDate: date.parse(input.date || null) });
    refresh(planId);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function deletePlanAction(planId: string): Promise<PlanResult> {
  try {
    const user = await requireUser();
    await deletePlan(uuid.parse(planId), user.id);
  } catch (err) {
    return fail(err);
  }
  revalidatePath('/plans');
  redirect('/plans');
}

const stopInput = z.object({
  id: uuid,
  time,
  kind: z.string().max(40).nullable(),
  title,
  placeId: uuid.nullable(),
  eventId: uuid.nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  locked: z.boolean(),
  stay: z.number().int().min(5).max(720).nullable(),
  note: z.string().trim().max(200, 'Keep the note under 200 characters').nullable(),
});

/** Save every stop in the day, in order. Used after each change in the planner. */
export async function saveStopsAction(planId: string, stops: z.infer<typeof stopInput>[]): Promise<PlanResult> {
  try {
    const user = await requireUser();
    await saveStops(uuid.parse(planId), user.id, z.array(stopInput).max(MAX_STOPS, `A day plan can have up to ${MAX_STOPS} stops.`).parse(stops));
    revalidatePath('/plans');
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

/** Different places for the unlocked stops. Returns the new day so the page can show it at once. */
export async function reshuffleAction(planId: string): Promise<PlanResult<{ stops: StopRow[] }>> {
  try {
    const user = await requireUser();
    await reshufflePlan(uuid.parse(planId), user.id, userLocation(user), { defer: after });
    revalidatePath('/plans');
    return { ok: true, stops: (await getPlan(planId))!.stops };
  } catch (err) {
    return fail(err);
  }
}

/** Add a place or event to one of your plans, or to a new one. Returns the plan's id. */
export async function addToPlanAction(
  planId: string | null,
  what: { placeId: string } | { eventId: string },
  opts: { index: number | null; title?: string; date?: string | null },
): Promise<PlanResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const item = z.union([z.object({ placeId: uuid }), z.object({ eventId: uuid })]).parse(what);
    const index = z.number().int().min(0).max(MAX_STOPS).nullable().parse(opts.index);
    const id = planId ? uuid.parse(planId) : await createPlan(user.id, { title: title.parse(opts.title), planDate: date.parse(opts.date ?? null) });
    await addToPlan(id, user.id, item, index);
    refresh(id);
    return { ok: true, id };
  } catch (err) {
    return fail(err);
  }
}

export async function joinPlanAction(planId: string, on: boolean): Promise<PlanResult> {
  try {
    const user = await requireUser();
    await joinPlan(uuid.parse(planId), user.id, on);
    refresh(planId);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function copyPlanAction(planId: string): Promise<PlanResult> {
  let id: string;
  try {
    const user = await requireUser();
    id = await copyPlan(uuid.parse(planId), user.id);
  } catch (err) {
    return fail(err);
  }
  revalidatePath('/plans');
  redirect(`/plans/${id}`);
}
