import Link from "next/link";
import { requireOrganizer } from "@/lib/dashboard";
import { db } from "@/lib/db";
import { Stat } from "@/components/ui/misc";
import { Card, SectionTitle } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { CopyField } from "@/components/event/share";
import { JoinsChart, BreakdownBars } from "@/components/dashboard/charts";
import { appUrl, parseList, relativeTime } from "@/lib/utils";
import { EVENT_GOALS, SO_CATEGORIES, answerText, parseAnswers, parseJoinQuestions, parseSO } from "@/lib/constants";
import { SupplyDemand, Results } from "@/components/dashboard/insights";
import { getQuestions } from "@/lib/questions";
import { Button } from "@/components/ui/button";
import { fiveStats } from "@/lib/five";
import { Sparkles, Megaphone, ArrowBigUp, Download, Repeat, BarChart3 } from "lucide-react";
import { ordinalEvent, returningGuests } from "@/lib/returning";

export default async function DashboardOverview({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, attendees } = await requireOrganizer(slug);
  const [messages, meetings, topQs, fs] = await Promise.all([
    db.message.count({ where: { eventId: event.id } }),
    db.meeting.findMany({ where: { eventId: event.id, status: "CONFIRMED" }, select: { requesterId: true, otherId: true } }),
    getQuestions(event.id, "STAGE").then((q) => q.slice(0, 4)),
    fiveStats(event.id),
  ]);
  const guests = attendees.filter((a) => a.userId !== event.organizerId);
  const back = await returningGuests(event, guests.map((a) => a.userId));
  const regulars = guests
    .map((a) => ({ a, yours: back.byUser.get(a.userId)?.yours ?? 0 }))
    .filter((x) => x.yours > 0)
    .sort((x, y) => y.yours - x.yours)
    .slice(0, 5);
  const metBy = meetings.reduce<Record<string, number>>((m, x) => { m[x.requesterId] = (m[x.requesterId] ?? 0) + 1; m[x.otherId] = (m[x.otherId] ?? 0) + 1; return m; }, {});
  const withGoal = guests.filter((a) => a.goalTarget);
  const goalHit = withGoal.filter((a) => (metBy[a.userId] ?? 0) >= (a.goalTarget ?? 0)).length;
  const answered = guests.filter((a) => a.outcome && a.outcome !== "SKIPPED");
  const outcome = (o: string) => answered.filter((a) => a.outcome === o).length;
  const notes = answered.filter((a) => a.outcomeNote).slice(0, 4).map((a) => ({ name: a.user.name, outcome: a.outcome!, note: a.outcomeNote! }));
  const soRows = SO_CATEGORIES.map((c) => ({
    id: c.id, label: c.seek,
    seek: guests.filter((a) => parseSO(a.seeking ?? a.user.seeking).some((x) => x.c === c.id)).length,
    offer: guests.filter((a) => parseSO(a.offering ?? a.user.offering).some((x) => x.c === c.id)).length,
  }));
  const joinQs = parseJoinQuestions(event.questions);
  const answerSummaries = joinQs.map((q) => {
    const all = guests.map((a) => parseAnswers(a.answers)[q.id]).filter((x) => x && (!Array.isArray(x) || x.length));
    const counts = q.type === "text" ? [] : q.options.map((o) => ({ label: o, value: all.filter((x) => (Array.isArray(x) ? x.includes(o) : x === o)).length })).filter((x) => x.value);
    const recent = q.type === "text" ? guests.filter((a) => parseAnswers(a.answers)[q.id]).slice(0, 4).map((a) => ({ name: a.user.name, text: answerText(parseAnswers(a.answers)[q.id]) })) : [];
    return { q, n: all.length, counts, recent };
  });
  const checkedIn = attendees.filter((a) => a.checkedInAt).length;
  const statusCounts = ["HIRING", "OPEN_TO_WORK", "RAISING", "INVESTING", "NETWORKING"].map((s) => ({ label: s === "OPEN_TO_WORK" ? "Open to work" : s[0] + s.slice(1).toLowerCase(), value: attendees.filter((a) => a.user.status === s).length }));
  const count = (list: string[]) => Object.entries(list.reduce<Record<string, number>>((m, r) => ((m[r] = (m[r] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value }));
  const roles = count(attendees.flatMap((a) => parseList(a.user.roles)));
  const industries = count(attendees.map((a) => a.user.industry).filter(Boolean) as string[]);
  const goals = count(attendees.flatMap((a) => parseList(a.goals).map((g) => EVENT_GOALS.find((x) => x.id === g)?.label ?? g)));
  const interests = count(attendees.flatMap((a) => parseList(a.user.interests)));

  // Joins per day: the 14 days up to event start, or up to now if the event is still ahead.
  const days: Array<{ label: string; value: number; iso: string }> = [];
  const now = new Date();
  const started = event.startsAt < now;
  const end = new Date(started ? event.startsAt : now); end.setHours(0, 0, 0, 0);
  for (let i = 13; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 864e5);
    const next = new Date(d.getTime() + 864e5);
    days.push({ label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }), iso: d.toISOString(), value: attendees.filter((a) => a.joinedAt >= d && a.joinedAt < next).length });
  }
  const url = appUrl(`/e/${slug}`);

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Going" value={attendees.length} hint={event.capacity ? `of ${event.capacity} spots` : "no capacity limit"} fill="ink" />
        <Stat label="Checked in" value={checkedIn} hint={attendees.length ? `${Math.round((checkedIn / attendees.length) * 100)}% of guests` : undefined} fill="accent" />
        <Stat label="Meetings confirmed" value={meetings.length} hint={fs.picks ? `${fs.pct}% of \u201c5 to meet\u201d picks met · ${messages} messages` : `both sides tapped \u201cwe met\u201d · ${messages} messages`} fill="gold" />
        <Stat label="Hit their goal" value={withGoal.length ? `${Math.round((goalHit / withGoal.length) * 100)}%` : "—"} hint={withGoal.length ? `${goalHit} of ${withGoal.length} guests with a goal` : "guests set a goal when they join"} fill="emerald" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card className="p-5">
            <SectionTitle sub={started ? "New guests per day, two weeks before the event" : "New guests per day, last two weeks"}>Joins</SectionTitle>
            <JoinsChart data={days} />
          </Card>
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="p-5"><SectionTitle>Who&apos;s in the room</SectionTitle><BreakdownBars data={statusCounts.filter((s) => s.value)} total={attendees.length} /></Card>
            <Card className="p-5"><SectionTitle>Roles</SectionTitle><BreakdownBars data={roles} total={attendees.length} tone="emerald" /></Card>
            <Card className="p-5"><SectionTitle>What guests want</SectionTitle><BreakdownBars data={goals} total={attendees.length} empty="Guests pick goals when they join." tone="gold" /></Card>
            <Card className="p-5"><SectionTitle>Industries</SectionTitle><BreakdownBars data={industries} total={attendees.length} tone="ink" /></Card>
          </div>
          <Card className="p-5"><SectionTitle sub="What guests are seeking vs what they can offer. Gaps are who to invite next.">Supply &amp; demand</SectionTitle><SupplyDemand rows={soRows} /></Card>
          {event.endsAt < now && <Card className="p-5"><SectionTitle sub="Asked the morning after: did you get what you came for?">Results</SectionTitle><Results yes={outcome("YES")} partly={outcome("PARTLY")} no={outcome("NO")} responded={answered.length} guests={guests.length} goalHit={goalHit} withGoal={withGoal.length} notes={notes} /></Card>}
          {joinQs.length > 0 && (
            <Card className="p-5">
              <SectionTitle sub="From your join questions" action={<a href={`/dashboard/${slug}/guests.csv`} className="inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline"><Download size={13} /> CSV</a>}>Guest answers</SectionTitle>
              <div className="grid gap-6 md:grid-cols-2">
                {answerSummaries.map(({ q, n, counts, recent }) => (
                  <div key={q.id}>
                    <div className="mb-2 text-[14px] font-bold">{q.label} <span className="font-normal text-tertiary">· {n} answers{q.public ? " · public" : ""}</span></div>
                    {q.type === "text" ? (
                      recent.length ? <ul className="space-y-1.5">{recent.map((r, i) => <li key={i} className="rounded-xl bg-sunken px-3 py-2 text-[13px]">{r.text} <span className="text-tertiary">— {r.name}</span></li>)}</ul> : <p className="text-[13px] text-secondary">No answers yet.</p>
                    ) : <BreakdownBars data={counts} total={n} empty="No answers yet." tone="ink" />}
                  </div>
                ))}
              </div>
            </Card>
          )}
          <Card className="p-5"><SectionTitle sub="Good material for a session or a table topic">Top interests</SectionTitle><BreakdownBars data={interests} total={attendees.length} /></Card>
        </div>
        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="text-[15px] font-semibold">Invite link</h3>
            <p className="mb-3 mt-0.5 text-[13px] text-secondary">Share on WhatsApp, Telegram or email. Shows a rich preview card.</p>
            <CopyField value={url} />
            <div className="mt-3 grid grid-cols-2 gap-2"><Button href={`/e/${slug}/poster`} variant="secondary" size="sm">Print QR poster</Button><Button href={`/dashboard/${slug}/announcements`} variant="secondary" size="sm"><Megaphone size={14} /> Announce</Button></div>
            {event.endsAt < now && <Button href={`/e/${slug}/recap`} variant="outline" size="sm" className="mt-2 w-full"><BarChart3 size={14} /> View public recap</Button>}
          </Card>
          <Card className="p-5" data-returning>
            <h3 className="flex items-center gap-2 text-[15px] font-semibold"><Repeat size={15} className="text-accent" /> Returning guests</h3>
            <p className="mt-1 text-[13px] text-secondary">
              {back.total ? <><b className="font-semibold text-fg">{back.returning + back.regulars} of {back.total}</b> came to one of your events before.</> : "Shows once guests join."}
            </p>
            {back.total > 0 && (
              <div className="mt-3">
                <BreakdownBars total={back.total} tone="ink" data={[
                  { label: "Regulars (3rd+ event)", value: back.regulars },
                  { label: "Back for a 2nd event", value: back.returning },
                  { label: "New to your events", value: back.newToYou },
                  { label: "First event on iConnect", value: back.newToApp },
                ]} />
              </div>
            )}
            {regulars.length > 0 && (
              <ul className="mt-4 space-y-1 border-t border-separator pt-3">
                {regulars.map(({ a, yours }) => (
                  <li key={a.userId}><Link href={`/u/${a.userId}?event=${slug}`} className="-mx-2 flex items-center gap-2.5 rounded-xl p-2 hover:bg-sunken">
                    <Avatar name={a.user.name} src={a.user.image} size={30} />
                    <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{a.user.name}</span>
                    <span className="shrink-0 rounded-full bg-sunken px-2 py-0.5 text-[11px] font-bold text-secondary">{ordinalEvent(yours + 1)}</span>
                  </Link></li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between"><h3 className="text-[15px] font-semibold">Recent joins</h3><Link href={`/dashboard/${slug}/guests`} className="text-[13px] font-medium text-accent hover:underline">All guests</Link></div>
            <ul className="mt-3 space-y-1">
              {attendees.slice(0, 8).map((a) => (
                <li key={a.id}><Link href={`/u/${a.userId}?event=${slug}`} className="-mx-2 flex items-center gap-2.5 rounded-xl p-2 hover:bg-sunken"><Avatar name={a.user.name} src={a.user.image} size={34} /><div className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium">{a.user.name}</div><div className="truncate text-[12px] text-secondary">{a.user.headline || a.user.title}</div></div><div className="flex flex-col items-end gap-0.5"><StatusBadge status={a.user.status} size="xs" /><span className="text-[11px] text-tertiary">{relativeTime(a.joinedAt)}</span></div></Link></li>
              ))}
              {attendees.length === 0 && <li className="text-[14px] text-secondary">No guests yet — share the link.</li>}
            </ul>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between"><h3 className="text-[15px] font-semibold">Top questions</h3><Link href={`/dashboard/${slug}/questions`} className="text-[13px] font-medium text-accent hover:underline">Moderate</Link></div>
            <ul className="mt-3 space-y-2">
              {topQs.map((q) => <li key={q.id} className="flex items-start gap-2.5 text-[14px]"><span className="numeral flex w-8 shrink-0 items-center gap-0.5 text-[14px] text-accent"><ArrowBigUp size={14} />{q.votes}</span><span className={q.answeredAt ? "text-tertiary line-through" : ""}>{q.body}</span></li>)}
              {topQs.length === 0 && <li className="text-[14px] text-secondary">None yet. Guests can add one when they join.</li>}
            </ul>
          </Card>
          <div className="relative overflow-hidden rounded-[22px] bg-[#121110] p-6 text-white">
            <span className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gold" aria-hidden />
            <h3 className="relative flex items-center gap-1.5 font-display text-[22px] font-extrabold tracking-[-0.04em]"><Sparkles size={18} className="text-gold" /> Play matchmaker</h3>
            <p className="relative mt-2 max-w-[240px] text-[14px] text-white/70">See the strongest pairs in the room and introduce them yourself.</p>
            <Button href={`/dashboard/${slug}/intros`} size="sm" variant="white" className="relative mt-4">Best introductions</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
