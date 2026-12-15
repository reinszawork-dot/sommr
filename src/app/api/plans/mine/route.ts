import { apiUser, json } from '@/server/api';
import { dateKey } from '@/lib/time';
import { getPlan, listPlans } from '@/server/services/plans';

/** GET /api/plans/mine — your coming and undated plans with their stops, for "Add to plan". */
export async function GET() {
  const user = await apiUser();
  if (user instanceof Response) return user;
  const today = dateKey();
  const mine = (await listPlans(user.id)).filter((p) => p.role === 'owner' && (!p.plan_date || p.plan_date >= today)).slice(0, 8);
  const plans = (await Promise.all(mine.map((p) => getPlan(p.id)))).filter((p) => p != null);
  return json({
    plans: plans.map((p) => ({
      id: p.id,
      title: p.title,
      date: p.plan_date,
      stops: p.stops.map((s) => ({
        id: s.id, start_time: s.start_time, kind: s.kind, title: s.title, place_id: s.place_id, event_id: s.event_id, place_name: s.place_name,
        lat: s.lat, lng: s.lng, locked: s.locked, stay_minutes: s.stay_minutes,
      })),
    })),
  });
}
