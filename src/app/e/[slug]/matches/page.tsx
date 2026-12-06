import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getEventContext, getAttendees } from "@/lib/events";
import { rankMatches, toMatchProfile } from "@/lib/matching";
import { aiEnabled, aiIcebreaker } from "@/lib/ai";
import { Shell } from "@/components/nav/shell";
import { EventSubHeader } from "@/components/event/event-header";
import { PersonCard } from "@/components/person-card";
import { EmptyState } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { parseList } from "@/lib/utils";
import { MatchActions } from "@/components/event/match-actions";
import { Sparkles, UserRoundPen } from "lucide-react";
import { meetingStates, NO_MEETING } from "@/lib/meetings";
import { MetButton } from "@/components/met-button";
import { GoalTracker } from "@/components/goal-tracker";
import { SO_ANSWERS, parseSO } from "@/lib/constants";
import { getFive } from "@/lib/five";
import { FiveToMeet } from "@/components/five/five-to-meet";
import { eventPhase } from "@/lib/utils";

export const metadata = { title: "People to meet" };

export default async function MatchesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(`/e/${slug}/matches`)}`);
  if (!ctx.isAttendee) redirect(`/e/${slug}`);
  const { user, event, attendance } = ctx;
  const attendees = await getAttendees(event.id);
  const me = toMatchProfile(user, attendance);
  const others = attendees.filter((a) => a.userId !== user.id).map((a) => toMatchProfile(a.user, a));
  const isGuest = !ctx.isOrganizer && Boolean(attendance);
  const five = isGuest ? await getFive(user, attendance, event) : null;
  const picked = new Set(five?.picks.map((p) => p.targetId));
  const ranked = rankMatches(me, others).filter((m) => !picked.has(m.userId)).slice(0, 12);
  const byId = new Map(attendees.map((a) => [a.userId, a]));
  const met = await meetingStates(user.id, event.id);
  const metCount = [...met.values()].filter((m) => m.state === "met").length;
  const waiting = [...met.values()].filter((m) => m.state === "waiting").length;
  const helpfulOffers = [...new Set(me.seeking.flatMap((s) => SO_ANSWERS[s.c] ?? [s.c]))];
  const seeksICanAnswer = Object.entries(SO_ANSWERS).filter(([, offers]) => me.offering.some((o) => offers.includes(o.c))).map(([seek]) => seek);
  const profileThin = (!me.seeking.length && !me.offering.length) || parseList(user.interests).length === 0;

  // Optional AI polish for the top 3 icebreakers (deterministic fallback otherwise).
  const aiLines = aiEnabled() ? await Promise.all(ranked.slice(0, 3).map((m) => aiIcebreaker(me, others.find((o) => o.id === m.userId)!, event.title))) : [];

  return (
    <Shell wide>
      <EventSubHeader event={event} isOrganizer={ctx.isOrganizer} active="matches" />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-[30px] font-extrabold tracking-[-0.04em]"><Sparkles size={22} className="text-accent" /> People you should meet</h1>
          <p className="mt-1 text-[15px] text-secondary">Ranked by fit. Updates as people join.</p>
        </div>
        <Link href="/me" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-accent hover:underline"><UserRoundPen size={15} /> Improve my matches</Link>
      </div>
      {!ctx.isOrganizer && <div className="mb-5"><GoalTracker slug={slug} met={metCount} target={attendance?.goalTarget ?? null} intent={attendance?.intent} live={false} pending={waiting} /></div>}
      {profileThin && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-yellow/30 bg-yellow-tint p-4 text-[14px]">
          <span>Say what you&apos;re seeking and offering — it&apos;s the biggest boost to your matches.</span>
          <Button href={ctx.isOrganizer ? "/me" : `/e/${slug}/join?edit=1`} size="sm" variant="secondary">Add it now</Button>
        </div>
      )}
      {five && five.picks.length > 0 && <div className="mb-8"><FiveToMeet five={five} slug={slug} eventId={event.id} phase={eventPhase(event.startsAt, event.endsAt)} /></div>}
      {five && five.picks.length > 0 && ranked.length > 0 && <h2 className="mb-4 font-display text-[22px] font-extrabold tracking-[-0.03em]">More people worth meeting</h2>}
      {ranked.length === 0 && five?.picks.length ? null : ranked.length === 0 ? (
        <EmptyState icon={<Sparkles size={22} />} title="No one else here yet" body="Suggestions appear as soon as other people join." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ranked.map((m, i) => {
            const a = byId.get(m.userId)!;
            const icebreaker = aiLines[i] || m.icebreaker;
            return (
              <PersonCard key={m.userId} person={a.user} match={m} checkedIn={Boolean(a.checkedInAt)} highlightInterests={parseList(user.interests)}
                so={{ seeking: parseSO(a.seeking ?? a.user.seeking), offering: parseSO(a.offering ?? a.user.offering), highlightOffer: helpfulOffers, highlightSeek: seeksICanAnswer }}
                footer={<MatchActions userId={a.userId} slug={slug} icebreaker={icebreaker} name={a.user.name}
                  met={<MetButton otherId={a.userId} otherName={a.user.name} eventId={event.id} initial={met.get(a.userId) ?? NO_MEETING} />} />} />
            );
          })}
        </div>
      )}
    </Shell>
  );
}
