import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell } from "@/components/nav/shell";
import { Card, EmptyState, SectionTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BreakdownBars } from "@/components/dashboard/charts";
import { eventPhase, formatShortDate, pluralize } from "@/lib/utils";
import { KUDOS, OUTCOMES } from "@/lib/constants";
import { Stat } from "@/components/ui/misc";
import { CalendarDays, TrendingUp, Users, Handshake, Heart, BarChart3, CheckCircle2, ArrowRight } from "lucide-react";
import Image from "next/image";

export const metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const user = await requireUser("/me/analytics");
  const events = await db.event.findMany({
    where: { organizerId: user.id },
    orderBy: { startsAt: "desc" },
    include: {
      _count: { select: { attendances: true } },
      attendances: { select: { outcome: true, checkedInAt: true, goalTarget: true, userId: true } },
    },
  });

  if (events.length === 0) {
    return (
      <Shell>
        <div className="mx-auto max-w-3xl">
          <h1 className="font-display text-[40px] font-extrabold tracking-[-0.04em]">Analytics</h1>
          <EmptyState icon={<BarChart3 size={22} />} title="No events yet" body="Host your first event to see analytics here." action={<Button href="/events/new">Create an event</Button>} />
        </div>
      </Shell>
    );
  }

  const eventIds = events.map((e) => e.id);
  const [meetings, kudos, messages] = await Promise.all([
    db.meeting.count({ where: { eventId: { in: eventIds }, status: "CONFIRMED" } }),
    db.kudos.count({ where: { meeting: { eventId: { in: eventIds } } } }),
    db.message.count({ where: { eventId: { in: eventIds } } }),
  ]);

  const totalAttendees = events.reduce((sum, e) => sum + e._count.attendances, 0);
  const totalCheckedIn = events.reduce((sum, e) => sum + e.attendances.filter((a) => a.checkedInAt).length, 0);
  const pastEvents = events.filter((e) => eventPhase(e.startsAt, e.endsAt) === "past");
  const liveEvents = events.filter((e) => eventPhase(e.startsAt, e.endsAt) === "live");
  const upcomingEvents = events.filter((e) => eventPhase(e.startsAt, e.endsAt) === "upcoming");

  const allOutcomes = events.flatMap((e) => e.attendances.filter((a) => a.outcome));
  const outcomeData = OUTCOMES.map((o) => ({
    label: o.label,
    value: allOutcomes.filter((a) => a.outcome === o.id).length,
  }));
  const totalOutcomes = allOutcomes.length;

  // Per-event attendance for the bar chart
  const eventAttendance = pastEvents.slice(0, 10).reverse().map((e) => ({
    label: e.title.length > 20 ? e.title.slice(0, 18) + "..." : e.title,
    value: e._count.attendances,
  }));

  // Check-in rate per event
  const checkInRates = pastEvents.slice(0, 10).reverse().map((e) => {
    const total = e.attendances.length;
    const checked = e.attendances.filter((a) => a.checkedInAt).length;
    return { label: e.title.length > 20 ? e.title.slice(0, 18) + "..." : e.title, value: total ? Math.round((checked / total) * 100) : 0 };
  });

  // Unique attendees across all events
  const uniqueAttendees = new Set(events.flatMap((e) => e.attendances.map((a) => a.userId)));
  const repeatAttendees = events.flatMap((e) => e.attendances.map((a) => a.userId)).reduce<Record<string, number>>((m, id) => { m[id] = (m[id] ?? 0) + 1; return m; }, {});
  const repeaters = Object.values(repeatAttendees).filter((c) => c > 1).length;

  // Goal achievement
  const withGoal = events.flatMap((e) => e.attendances.filter((a) => a.goalTarget));

  // Average attendees per event (past only)
  const avgAttendees = pastEvents.length ? Math.round(pastEvents.reduce((s, e) => s + e._count.attendances, 0) / pastEvents.length) : 0;

  // Kudos breakdown
  const kudosCounts = await db.kudos.groupBy({ by: ["kind"], where: { meeting: { eventId: { in: eventIds } } }, _count: true });
  const kudosData = KUDOS.map((k) => ({
    label: `${k.emoji} ${k.label}`,
    value: kudosCounts.find((c) => c.kind === k.id)?._count ?? 0,
  })).filter((d) => d.value);

  return (
    <Shell>
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-1">Organizer</p>
        <h1 className="font-display text-[40px] font-extrabold tracking-[-0.04em]">Analytics</h1>
        <p className="mt-1 text-[15px] text-secondary">Performance across all your events.</p>
      </div>

      {/* Top-line stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <Stat label="Total events" value={events.length} hint={`${pastEvents.length} past · ${liveEvents.length} live · ${upcomingEvents.length} upcoming`} fill="ink" />
        <Stat label="Total attendees" value={totalAttendees} hint={`${uniqueAttendees.size} unique · ${repeaters} returned`} fill="accent" />
        <Stat label="Avg per event" value={avgAttendees} hint={pastEvents.length ? `across ${pluralize(pastEvents.length, "past event", "past events")}` : undefined} fill="gold" />
        <Stat label="Check-in rate" value={totalAttendees ? `${Math.round((totalCheckedIn / totalAttendees) * 100)}%` : "—"} hint={`${totalCheckedIn} of ${totalAttendees} checked in`} fill="emerald" />
      </div>

      <div className="grid gap-3 sm:grid-cols-3 mb-8">
        <Card className="flex flex-col items-center gap-1 p-4 text-center">
          <Handshake className="h-5 w-5 text-blue-600" />
          <span className="text-2xl font-bold">{meetings}</span>
          <span className="text-xs text-muted">Meetings confirmed</span>
        </Card>
        <Card className="flex flex-col items-center gap-1 p-4 text-center">
          <Heart className="h-5 w-5 text-rose-500" />
          <span className="text-2xl font-bold">{kudos}</span>
          <span className="text-xs text-muted">Kudos exchanged</span>
        </Card>
        <Card className="flex flex-col items-center gap-1 p-4 text-center">
          <TrendingUp className="h-5 w-5 text-primary" />
          <span className="text-2xl font-bold">{messages}</span>
          <span className="text-xs text-muted">Messages sent</span>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 mb-8">
        {/* Attendance per event */}
        {eventAttendance.length > 0 && (
          <Card className="p-5">
            <SectionTitle sub="Last 10 past events">Attendance by event</SectionTitle>
            <BreakdownBars data={eventAttendance} total={Math.max(...eventAttendance.map((d) => d.value))} tone="accent" />
          </Card>
        )}

        {/* Check-in rates */}
        {checkInRates.length > 0 && (
          <Card className="p-5">
            <SectionTitle sub="Percentage of attendees who checked in">Check-in rate by event</SectionTitle>
            <BreakdownBars data={checkInRates} total={100} tone="emerald" />
          </Card>
        )}

        {/* Outcomes */}
        {totalOutcomes > 0 && (
          <Card className="p-5">
            <SectionTitle sub={`${pluralize(totalOutcomes, "response", "responses")} across all events`}>Outcome summary</SectionTitle>
            <BreakdownBars data={outcomeData.filter((d) => d.value)} total={totalOutcomes} tone="gold" />
          </Card>
        )}

        {/* Kudos breakdown */}
        {kudosData.length > 0 && (
          <Card className="p-5">
            <SectionTitle sub={`${kudos} kudos across all events`}>Kudos breakdown</SectionTitle>
            <BreakdownBars data={kudosData} total={Math.max(...kudosData.map((d) => d.value))} tone="accent" />
          </Card>
        )}
      </div>

      {/* Event list */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Your events</h2>
        <div className="space-y-3">
          {events.map((e) => {
            const phase = eventPhase(e.startsAt, e.endsAt);
            const checked = e.attendances.filter((a) => a.checkedInAt).length;
            return (
              <Card key={e.id} className="flex flex-wrap items-center gap-4 p-3 pr-4">
                <Link href={`/dashboard/${e.slug}`} className="relative h-16 w-24 shrink-0 overflow-hidden rounded-xl">
                  <Image src={e.coverImage} alt="" fill sizes="120px" className="object-cover" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/dashboard/${e.slug}`} className="text-sm font-semibold hover:underline">{e.title}</Link>
                  <div className="text-xs text-muted mt-0.5">{formatShortDate(e.startsAt)} · {e._count.attendances} attendees · {checked} checked in</div>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  {phase === "past" && (
                    <span className="rounded-full bg-muted/10 px-2 py-0.5 font-medium text-muted">Past</span>
                  )}
                  {phase === "live" && (
                    <span className="rounded-full bg-red/10 px-2 py-0.5 font-medium text-red">Live</span>
                  )}
                  {phase === "upcoming" && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">Upcoming</span>
                  )}
                  <Button href={`/dashboard/${e.slug}`} size="sm" variant="ghost"><ArrowRight size={14} /></Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </Shell>
  );
}
