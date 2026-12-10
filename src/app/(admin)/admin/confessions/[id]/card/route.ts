import { requireAdmin } from '@/server/auth';
import { confessionCard } from '@/server/confession-card';
import { maybeOne, sql } from '@/server/db';

export const dynamic = 'force-dynamic';

/** The Instagram post card for an approved confession. ?download=1 saves it as a file. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response('Not found', { status: 404 });
  const c = await maybeOne<{ body: string; city: string | null; number: number | null }>(sql`
    select body, city, number from confessions where id = ${id} and status = 'approved'`);
  if (!c) return new Response('Not found', { status: 404 });
  const png = await confessionCard(c).then((r) => r.arrayBuffer());
  const headers: Record<string, string> = { 'Content-Type': 'image/png', 'Cache-Control': 'private, no-store' };
  if (new URL(req.url).searchParams.has('download')) headers['Content-Disposition'] = `attachment; filename="somer-confession-${c.number ?? id.slice(0, 8)}.png"`;
  return new Response(png, { headers });
}
