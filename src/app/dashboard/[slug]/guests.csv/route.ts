import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { parseList } from "@/lib/utils";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const event = await db.event.findUnique({ where: { slug } });
  if (!user || !event || event.organizerId !== user.id) return new Response("Forbidden", { status: 403 });
  const rows = await db.attendance.findMany({ where: { eventId: event.id }, include: { user: true }, orderBy: { joinedAt: "asc" } });
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = ["Name", "Email", "Headline", "Title", "Company", "City", "Status", "Roles", "Interests", "Looking for", "LinkedIn", "Goal at event", "Joined", "Checked in"];
  const lines = rows.map((r) => [r.user.name, r.user.email, r.user.headline, r.user.title, r.user.company, r.user.city, r.user.status, parseList(r.user.roles).join("; "), parseList(r.user.interests).join("; "), parseList(r.user.lookingFor).join("; "), r.user.linkedin, r.intent, r.joinedAt.toISOString(), r.checkedInAt?.toISOString() ?? ""].map(esc).join(","));
  return new Response([header.map(esc).join(","), ...lines].join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${slug}-guests.csv"` } });
}
