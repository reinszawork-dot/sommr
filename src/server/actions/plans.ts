'use server';

import { after } from 'next/server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { TIME_RE, nextSaturday } from '@/lib/plans';
import { requireUser } from '../auth';
import { UserError } from '../errors';
import { userLocation } from '../services/context';
import {
  addStop,
  copyPlan,
  createPlan,
  createPlanFromMood,
  deletePlan,
  joinPlan,
  removeStop,
  setStopPlace,
  updatePlan,
  updateStop,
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
    if (mood) {
      id = await createPlanFromMood(user.id, { mood, planDate: planDate ?? nextSaturday(), near }, { defer: after });
    } else {
      id = await createPlan(user.id, { title: title.parse(form.get('title')), planDate });
    }
  } catch (err) {
    return { error: fail(err).error };
  }
  revalidatePath('/plans');
  redirect(`/plans/${id}`);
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

export async function addStopAction(
  planId: string,
  input: { time: string | null; kind: string | null; title: string; placeId: string | null },
): Promise<PlanResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const id = await addStop(uuid.parse(planId), user.id, {
      time: time.parse(input.time || null),
      kind: input.kind ? z.string().max(40).parse(input.kind) : null,
      title: title.parse(input.title),
      placeId: input.placeId ? uuid.parse(input.placeId) : null,
    });
    refresh(planId);
    return { ok: true, id };
  } catch (err) {
    return fail(err);
  }
}

export async function updateStopAction(planId: string, stopId: string, input: { time: string | null; title: string }): Promise<PlanResult> {
  try {
    const user = await requireUser();
    await updateStop(uuid.parse(planId), user.id, uuid.parse(stopId), { time: time.parse(input.time || null), title: title.parse(input.title) });
    refresh(planId);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function setStopPlaceAction(planId: string, stopId: string, placeId: string): Promise<PlanResult> {
  try {
    const user = await requireUser();
    await setStopPlace(uuid.parse(planId), user.id, uuid.parse(stopId), uuid.parse(placeId));
    refresh(planId);
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function removeStopAction(planId: string, stopId: string): Promise<PlanResult> {
  try {
    const user = await requireUser();
    await removeStop(uuid.parse(planId), user.id, uuid.parse(stopId));
    refresh(planId);
    return { ok: true };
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
