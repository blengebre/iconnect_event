import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { parseList } from "@/lib/utils";
import { answerText, parseAnswers, parseJoinQuestions, parseSO, soLabel, type SOItem } from "@/lib/constants";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const event = await db.event.findUnique({ where: { slug } });
  if (!user || !event || event.organizerId !== user.id) return new Response("Forbidden", { status: 403 });
  const [rows, meetings] = await Promise.all([
    db.attendance.findMany({ where: { eventId: event.id }, include: { user: true }, orderBy: { joinedAt: "asc" } }),
    db.meeting.findMany({ where: { eventId: event.id, status: "CONFIRMED" }, select: { requesterId: true, otherId: true } }),
  ]);
  const metBy = meetings.reduce<Record<string, number>>((m, x) => { m[x.requesterId] = (m[x.requesterId] ?? 0) + 1; m[x.otherId] = (m[x.otherId] ?? 0) + 1; return m; }, {});
  const questions = parseJoinQuestions(event.questions);
  // Quote every cell, and neutralise spreadsheet formulas in user-entered text.
  const esc = (v: unknown) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
  const so = (items: SOItem[], side: "seek" | "offer") => items.map((x) => `${soLabel(x.c, side)}${x.t ? `: ${x.t}` : ""}`).join("; ");
  const header = [
    "Name", "Email", "Headline", "Title", "Company", "City", "Status", "Roles", "Interests", "Looking for", "LinkedIn",
    "Seeking", "Offering", "Success looks like", "Meeting goal", "Meetings confirmed", "Question", "Joined", "Checked in", "Got what they came for", "Outcome note",
    ...questions.map((q) => q.label),
  ];
  const lines = rows.map((r) => {
    const answers = parseAnswers(r.answers);
    return [
      r.user.name, r.user.email, r.user.headline, r.user.title, r.user.company, r.user.city, r.user.status, parseList(r.user.roles).join("; "), parseList(r.user.interests).join("; "), parseList(r.user.lookingFor).join("; "), r.user.linkedin,
      so(parseSO(r.seeking ?? r.user.seeking), "seek"), so(parseSO(r.offering ?? r.user.offering), "offer"), r.intent, r.goalTarget ?? "", metBy[r.userId] ?? 0, r.question,
      r.joinedAt.toISOString(), r.checkedInAt?.toISOString() ?? "", r.outcome && r.outcome !== "SKIPPED" ? r.outcome : "", r.outcomeNote,
      ...questions.map((q) => answerText(answers[q.id])),
    ].map(esc).join(",");
  });
  return new Response([header.map(esc).join(","), ...lines].join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${slug}-guests.csv"` } });
}
