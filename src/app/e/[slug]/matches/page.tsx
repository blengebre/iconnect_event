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
  const ranked = rankMatches(me, others).slice(0, 12);
  const byId = new Map(attendees.map((a) => [a.userId, a]));
  const profileThin = !user.lookingFor || parseList(user.lookingFor).length === 0 || parseList(user.interests).length === 0;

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
      {profileThin && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-yellow/30 bg-yellow-tint p-4 text-[14px]">
          <span>Add who you want to meet for better matches.</span>
          <Button href="/me" size="sm" variant="secondary">Complete profile</Button>
        </div>
      )}
      {ranked.length === 0 ? (
        <EmptyState icon={<Sparkles size={22} />} title="No one else here yet" body="Suggestions appear as soon as other people join." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {ranked.map((m, i) => {
            const a = byId.get(m.userId)!;
            const icebreaker = aiLines[i] || m.icebreaker;
            return (
              <PersonCard key={m.userId} person={a.user} match={m} checkedIn={Boolean(a.checkedInAt)} highlightInterests={parseList(user.interests)}
                footer={<MatchActions userId={a.userId} slug={slug} icebreaker={icebreaker} name={a.user.name} />} />
            );
          })}
        </div>
      )}
    </Shell>
  );
}
