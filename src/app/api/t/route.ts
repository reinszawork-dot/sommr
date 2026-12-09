import { z } from 'zod';
import { CLIENT_EVENTS, cleanPath, eventIdFromPath } from '@/lib/analytics';
import { recordEvent } from '@/server/analytics';
import { getCurrentUser } from '@/server/auth';

export const dynamic = 'force-dynamic';

const body = z.object({
  name: z.enum(CLIENT_EVENTS),
  path: z.string().max(500),
  eventId: z.uuid().optional(),
  referrer: z.string().max(500).optional(),
});

/**
 * Collector for Somer's cookie-free usage statistics (see src/server/analytics.ts).
 * Accepts only same-origin beacons; always answers 204 so it never shows errors in the app.
 */
export async function POST(req: Request) {
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin') return new Response(null, { status: 204 });
  const text = await req.text();
  if (text.length > 2000) return new Response(null, { status: 204 });
  let parsed;
  try {
    parsed = body.safeParse(JSON.parse(text));
  } catch {
    return new Response(null, { status: 204 });
  }
  if (!parsed.success) return new Response(null, { status: 204 });
  const path = cleanPath(parsed.data.path);
  if (!path) return new Response(null, { status: 204 });
  const user = await getCurrentUser().catch(() => null);
  await recordEvent({
    name: parsed.data.name,
    path,
    eventId: parsed.data.eventId ?? eventIdFromPath(path),
    referrer: parsed.data.name === 'page_view' ? parsed.data.referrer : null,
    user,
  });
  return new Response(null, { status: 204 });
}
