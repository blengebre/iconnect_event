import { db } from "@/lib/db";
import { appUrl, buildICS } from "@/lib/utils";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return new Response("Not found", { status: 404 });
  const ics = buildICS({ ...event, url: appUrl(`/e/${slug}`) });
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${slug}.ics"` } });
}
