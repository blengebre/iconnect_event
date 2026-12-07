import { requireOrganizer } from "@/lib/dashboard";
import { GuestTable } from "@/components/dashboard/guest-table";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { parseList } from "@/lib/utils";
import { answerText, parseAnswers, parseJoinQuestions, parseSO, soLabel } from "@/lib/constants";
import { db } from "@/lib/db";
import { ordinalEvent, returningGuests } from "@/lib/returning";

export default async function DashboardGuests({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, attendees } = await requireOrganizer(slug);
  const qs = parseJoinQuestions(event.questions);
  const meetings = await db.meeting.findMany({ where: { eventId: event.id, status: "CONFIRMED" }, select: { requesterId: true, otherId: true } });
  const metBy = meetings.reduce<Record<string, number>>((m, x) => { m[x.requesterId] = (m[x.requesterId] ?? 0) + 1; m[x.otherId] = (m[x.otherId] ?? 0) + 1; return m; }, {});
  const back = await returningGuests(event, attendees.filter((a) => a.userId !== event.organizerId).map((a) => a.userId));
  const rows = attendees.map((a) => ({
    id: a.id, userId: a.userId, name: a.user.name, image: a.user.image, headline: a.user.headline, title: a.user.title, company: a.user.company,
    status: a.user.status, roles: parseList(a.user.roles), intent: a.intent, joinedAt: a.joinedAt.toISOString(), checkedInAt: a.checkedInAt?.toISOString() ?? null,
    passCode: a.passCode, isOrganizer: a.userId === event.organizerId,
    answers: qs.map((q) => ({ label: q.label, answer: answerText(parseAnswers(a.answers)[q.id]) })).filter((x) => x.answer),
    seeking: parseSO(a.seeking ?? a.user.seeking).map((x) => soLabel(x.c, "seek")).join(", "),
    offering: parseSO(a.offering ?? a.user.offering).map((x) => soLabel(x.c, "offer")).join(", "),
    goal: a.goalTarget ? `Met ${metBy[a.userId] ?? 0}/${a.goalTarget}` : "",
    returning: (back.byUser.get(a.userId)?.yours ?? 0) > 0 ? ordinalEvent((back.byUser.get(a.userId)?.yours ?? 0) + 1) : "",
  }));
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-display text-[26px] font-extrabold tracking-[-0.04em]">Guests</h2><p className="text-[14px] text-secondary">{rows.length} going · {rows.filter((r) => r.checkedInAt).length} checked in</p></div>
        <a href={`/dashboard/${slug}/guests.csv`} download><Button variant="secondary" size="sm"><Download size={14} /> Export CSV</Button></a>
      </div>
      <GuestTable rows={rows} slug={slug} />
    </div>
  );
}
