import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarDays, MapPin, Users, Handshake, Heart, MessageCircleQuestion, Trophy, ArrowLeft, TrendingUp, CheckCircle2, XCircle, MinusCircle } from "lucide-react";
import { db } from "@/lib/db";
import { getEventContext } from "@/lib/events";
import { eventPhase, formatEventDate, pluralize } from "@/lib/utils";
import { KUDOS, OUTCOMES } from "@/lib/constants";
import { Shell } from "@/components/nav/shell";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return { title: "Event not found" };
  return { title: `Recap — ${event.title}` };
}

export default async function RecapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  const { event } = ctx;

  const phase = eventPhase(event.startsAt, event.endsAt);
  if (phase === "upcoming") notFound();

  const [attendances, meetings, kudos, questions, circles] = await Promise.all([
    db.attendance.findMany({ where: { eventId: event.id }, include: { user: { select: { id: true, name: true, image: true, headline: true } } } }),
    db.meeting.findMany({ where: { eventId: event.id, status: "CONFIRMED" }, include: { requester: { select: { id: true, name: true, image: true } }, other: { select: { id: true, name: true, image: true } } } }),
    db.kudos.findMany({ where: { meeting: { eventId: event.id } }, include: { from: { select: { name: true } }, to: { select: { id: true, name: true, image: true } } } }),
    db.eventQuestion.findMany({ where: { eventId: event.id }, include: { author: { select: { name: true } }, _count: { select: { votes: true } } }, orderBy: { votes: { _count: "desc" } }, take: 5 }),
    db.circle.findMany({ where: { eventId: event.id }, include: { _count: { select: { members: true, messages: true } } } }),
  ]);

  const totalAttendees = attendances.length;
  const checkedIn = attendances.filter((a) => a.checkedInAt).length;
  const totalMeetings = meetings.length;
  const totalKudos = kudos.length;
  const totalQuestions = questions.length;
  const totalCircles = circles.length;

  const outcomes = attendances.filter((a) => a.outcome);
  const outcomeBreakdown = {
    YES: outcomes.filter((a) => a.outcome === "YES").length,
    PARTLY: outcomes.filter((a) => a.outcome === "PARTLY").length,
    NO: outcomes.filter((a) => a.outcome === "NO").length,
  };
  const totalOutcomes = outcomes.length;

  // Top kudos receivers
  const kudosByPerson = new Map<string, { name: string; image: string | null; count: number }>();
  for (const k of kudos) {
    const entry = kudosByPerson.get(k.toId) ?? { name: k.to.name ?? "Someone", image: k.to.image, count: 0 };
    entry.count++;
    kudosByPerson.set(k.toId, entry);
  }
  const topKudos = [...kudosByPerson.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 5);

  // Top connectors (most confirmed meetings)
  const meetingsByPerson = new Map<string, { name: string; image: string | null; count: number }>();
  for (const m of meetings) {
    for (const p of [m.requester, m.other]) {
      const entry = meetingsByPerson.get(p.id) ?? { name: p.name ?? "Someone", image: p.image, count: 0 };
      entry.count++;
      meetingsByPerson.set(p.id, entry);
    }
  }
  const topConnectors = [...meetingsByPerson.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 5);

  // Kudos breakdown by kind
  const kudosByKind = new Map<string, number>();
  for (const k of kudos) {
    kudosByKind.set(k.kind, (kudosByKind.get(k.kind) ?? 0) + 1);
  }

  // Outcome notes highlights
  const highlights = outcomes.filter((a) => a.outcomeNote && a.outcome === "YES").slice(0, 4).map((a) => ({
    name: a.user.name ?? "An attendee",
    image: a.user.image,
    note: a.outcomeNote!,
  }));

  return (
    <Shell>
      <div className="mb-2">
        <Link href={`/e/${slug}`} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to event
        </Link>
      </div>

      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-1">Post-event Recap</p>
        <h1 className="text-3xl font-bold tracking-tight">{event.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" /> {formatEventDate(event.startsAt, event.endsAt)}</span>
          <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {event.venue}, {event.city}</span>
        </div>
      </header>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 mb-8">
        <StatCard icon={<Users className="h-5 w-5 text-primary" />} label="Attendees" value={totalAttendees} />
        <StatCard icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />} label="Checked in" value={checkedIn} />
        <StatCard icon={<Handshake className="h-5 w-5 text-blue-600" />} label="Meetings" value={totalMeetings} />
        <StatCard icon={<Heart className="h-5 w-5 text-rose-500" />} label="Kudos" value={totalKudos} />
        <StatCard icon={<MessageCircleQuestion className="h-5 w-5 text-amber-600" />} label="Questions" value={totalQuestions} />
        <StatCard icon={<Trophy className="h-5 w-5 text-purple-600" />} label="Circles" value={totalCircles} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Outcomes */}
        {totalOutcomes > 0 && (
          <Card className="p-5">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" /> Outcome summary
            </h2>
            <div className="space-y-3">
              {OUTCOMES.map((o) => {
                const count = outcomeBreakdown[o.id as keyof typeof outcomeBreakdown] ?? 0;
                const pct = totalOutcomes > 0 ? Math.round((count / totalOutcomes) * 100) : 0;
                const Icon = o.id === "YES" ? CheckCircle2 : o.id === "PARTLY" ? MinusCircle : XCircle;
                const color = o.id === "YES" ? "bg-emerald-500" : o.id === "PARTLY" ? "bg-amber-500" : "bg-rose-400";
                return (
                  <div key={o.id}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon className={`h-4 w-4 ${o.id === "YES" ? "text-emerald-600" : o.id === "PARTLY" ? "text-amber-600" : "text-rose-500"}`} />
                        {o.label}
                      </span>
                      <span className="font-medium">{count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted/20 overflow-hidden">
                      <div className={`h-full rounded-full ${color} transition-all`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              <p className="text-xs text-muted mt-2">{pluralize(totalOutcomes, "response", "responses")} from {totalAttendees} attendees</p>
            </div>
          </Card>
        )}

        {/* Top Connectors */}
        {topConnectors.length > 0 && (
          <Card className="p-5">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Handshake className="h-5 w-5 text-blue-600" /> Top connectors
            </h2>
            <ol className="space-y-3">
              {topConnectors.map(([id, person], i) => (
                <li key={id} className="flex items-center gap-3">
                  <span className="w-5 text-center text-sm font-bold text-muted">{i + 1}</span>
                  <Avatar src={person.image} name={person.name} size={32} />
                  <div className="flex-1 min-w-0">
                    <Link href={`/u/${id}`} className="text-sm font-medium hover:underline truncate block">{person.name}</Link>
                  </div>
                  <span className="text-sm font-semibold text-primary">{pluralize(person.count, "meeting", "meetings")}</span>
                </li>
              ))}
            </ol>
          </Card>
        )}

        {/* Kudos leaderboard */}
        {topKudos.length > 0 && (
          <Card className="p-5">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Heart className="h-5 w-5 text-rose-500" /> Most appreciated
            </h2>
            <ol className="space-y-3">
              {topKudos.map(([id, person], i) => (
                <li key={id} className="flex items-center gap-3">
                  <span className="w-5 text-center text-sm font-bold text-muted">{i + 1}</span>
                  <Avatar src={person.image} name={person.name} size={32} />
                  <div className="flex-1 min-w-0">
                    <Link href={`/u/${id}`} className="text-sm font-medium hover:underline truncate block">{person.name}</Link>
                  </div>
                  <span className="text-sm font-semibold text-rose-500">{person.count} kudos</span>
                </li>
              ))}
            </ol>
            {kudosByKind.size > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {KUDOS.map((k) => {
                  const count = kudosByKind.get(k.id) ?? 0;
                  if (!count) return null;
                  return <span key={k.id} className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:bg-rose-950 dark:text-rose-300">{k.emoji} {k.label} ({count})</span>;
                })}
              </div>
            )}
          </Card>
        )}

        {/* Top questions */}
        {questions.length > 0 && (
          <Card className="p-5">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <MessageCircleQuestion className="h-5 w-5 text-amber-600" /> Top questions
            </h2>
            <ol className="space-y-3">
              {questions.map((q, i) => (
                <li key={q.id} className="flex gap-3">
                  <span className="w-5 text-center text-sm font-bold text-muted shrink-0">{i + 1}</span>
                  <div className="min-w-0">
                    <p className="text-sm">{q.body}</p>
                    <p className="text-xs text-muted mt-0.5">by {q.author.name} · {pluralize(q._count.votes, "upvote", "upvotes")}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        )}
      </div>

      {/* Highlights */}
      {highlights.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-4">What attendees said</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {highlights.map((h, i) => (
              <Card key={i} className="p-4 flex gap-3">
                <Avatar src={h.image} name={h.name} size={32} className="shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm italic text-muted">&ldquo;{h.note}&rdquo;</p>
                  <p className="text-xs font-medium mt-1">{h.name}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Circles summary */}
      {circles.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Trophy className="h-5 w-5 text-purple-600" /> Circles formed
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {circles.map((c) => (
              <Card key={c.id} className="p-4">
                <p className="font-medium text-sm">{c.name}</p>
                <p className="text-xs text-muted mt-1">
                  {pluralize(c._count.members, "member", "members")} · {pluralize(c._count.messages, "message", "messages")}
                </p>
              </Card>
            ))}
          </div>
        </section>
      )}
    </Shell>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <Card className="flex flex-col items-center gap-1 p-4 text-center">
      {icon}
      <span className="text-2xl font-bold">{value}</span>
      <span className="text-xs text-muted">{label}</span>
    </Card>
  );
}
