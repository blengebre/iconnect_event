import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CircleDashed, MessageCircle, Sparkles } from "lucide-react";
import { db } from "@/lib/db";
import { getEventContext, getAttendees } from "@/lib/events";
import { getMyCircle } from "@/lib/circles";
import { eventPhase } from "@/lib/utils";
import { Shell } from "@/components/nav/shell";
import { EventSubHeader } from "@/components/event/event-header";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Card, EmptyState } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MetButton } from "@/components/met-button";
import { CircleHeader } from "@/components/circles/your-circle";
import { CircleChat } from "@/components/circles/circle-chat";

export const metadata = { title: "Your circle" };

async function loadMessages(circleId: string) {
  const rows = await db.circleMessage.findMany({ where: { circleId }, orderBy: { createdAt: "desc" }, take: 200, include: { sender: { select: { id: true, name: true, image: true } } } });
  return rows.reverse();
}

export default async function CirclePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ c?: string }> }) {
  const { slug } = await params;
  const { c } = await searchParams;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(`/e/${slug}/circle`)}`);
  if (!ctx.isAttendee) redirect(`/e/${slug}`);
  const { user, event, isOrganizer } = ctx;
  const phase = eventPhase(event.startsAt, event.endsAt);

  // Host: look into any circle (read the chat, post as host). No "I met" here.
  if (isOrganizer) {
    const circles = await db.circle.findMany({ where: { eventId: event.id }, orderBy: { position: "asc" }, select: { id: true, name: true } });
    const circle = circles.find((x) => x.id === c) ?? circles[0];
    if (!circle) {
      return (
        <Shell wide>
          <EventSubHeader event={event} isOrganizer active="circle" />
          <EmptyState icon={<CircleDashed size={22} />} title="No circles yet" body="Turn circles on from your dashboard." action={<Button href={`/dashboard/${slug}/circles`}>Open circles</Button>} />
        </Shell>
      );
    }
    const [members, messages, attendees] = await Promise.all([
      db.circleMember.findMany({ where: { circleId: circle.id }, orderBy: { createdAt: "asc" }, select: { userId: true } }),
      loadMessages(circle.id),
      getAttendees(event.id),
    ]);
    const byId = new Map(attendees.map((a) => [a.userId, a]));
    const people = Object.fromEntries([
      ...messages.map((m) => [m.sender.id, { name: m.sender.name, image: m.sender.image }] as const),
      ...members.flatMap((m) => (byId.has(m.userId) ? [[m.userId, { name: byId.get(m.userId)!.user.name, image: byId.get(m.userId)!.user.image ?? null }] as const] : [])),
      [user.id, { name: user.name, image: user.image ?? null, host: true }] as const,
    ]);
    return (
      <Shell wide>
        <EventSubHeader event={event} isOrganizer active="circle" />
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <Link href={`/dashboard/${slug}/circles`} className="mr-2 inline-flex items-center gap-1 text-[14px] font-medium text-accent hover:underline"><ArrowLeft size={14} /> All circles</Link>
          {circles.map((x) => (
            <Link key={x.id} href={`/e/${slug}/circle?c=${x.id}`} className={x.id === circle.id ? "rounded-full bg-fg px-3 py-1.5 text-[13px] font-semibold text-bg" : "rounded-full bg-sunken px-3 py-1.5 text-[13px] font-semibold text-secondary hover:text-fg"}>{x.name}</Link>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <Card className="divide-y divide-separator">
            {members.filter((m) => byId.has(m.userId)).map((m) => { const a = byId.get(m.userId)!; return (
              <Link key={m.userId} href={`/u/${m.userId}?event=${slug}`} className="flex items-center gap-3 p-4 hover:bg-sunken">
                <Avatar name={a.user.name} src={a.user.image} size={40} />
                <div className="min-w-0 flex-1"><div className="truncate text-[15px] font-semibold">{a.user.name}</div><div className="truncate text-[13px] text-secondary">{a.user.headline || a.user.title}</div></div>
                <StatusBadge status={a.user.status} size="xs" />
              </Link>
            ); })}
          </Card>
          <ChatPanel>
            <CircleChat key={circle.id} circleId={circle.id} circleName={circle.name} meId={user.id} people={people}
              initial={messages.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString() }))} />
          </ChatPanel>
        </div>
      </Shell>
    );
  }

  const mine = await getMyCircle(user, event);
  if (!mine) {
    return (
      <Shell wide>
        <EventSubHeader event={event} isOrganizer={false} active="circle" />
        <EmptyState icon={<CircleDashed size={22} />} title="No circles at this event" body="The host hasn't turned on circles for this event." action={<Button href={`/e/${slug}/matches`}>See who to meet</Button>} />
      </Shell>
    );
  }
  const messages = await loadMessages(mine.circle.id);
  const people = Object.fromEntries([
    ...messages.map((m) => [m.sender.id, { name: m.sender.name, image: m.sender.image, host: m.sender.id === event.organizerId }] as const),
    ...mine.mates.map((m) => [m.attendee.userId, { name: m.attendee.user.name, image: m.attendee.user.image ?? null }] as const),
    // The host can post in any circle, so their name and label are known even before they write.
    [event.organizerId, { name: event.organizer.name, image: event.organizer.image ?? null, host: true }] as const,
    [user.id, { name: user.name, image: user.image ?? null }] as const,
  ]);
  const live = phase !== "past";

  return (
    <Shell wide>
      <EventSubHeader event={event} isOrganizer={false} active="circle" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section data-circle className="self-start overflow-hidden rounded-[28px] border border-separator bg-elevated shadow-sm">
          <CircleHeader mine={mine} />
          <ul className="divide-y divide-separator">
            {mine.mates.map((m) => {
              const u = m.attendee.user;
              return (
                <li key={m.attendee.userId} className="flex gap-3 p-4 sm:p-5">
                  <Link href={`/u/${m.attendee.userId}?event=${slug}`} className="shrink-0 self-start"><Avatar name={u.name} src={u.image} size={48} /></Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/u/${m.attendee.userId}?event=${slug}`} className="truncate text-[16px] font-bold hover:underline">{u.name}</Link>
                      <StatusBadge status={u.status} size="xs" />
                    </div>
                    {(u.headline || u.title) && <p className="mt-0.5 line-clamp-1 text-[14px] text-secondary">{u.headline || [u.title, u.company].filter(Boolean).join(" · ")}</p>}
                    {m.match.reasons[0] && <p className="mt-2 flex items-start gap-1.5 text-[13px] text-secondary"><Sparkles size={13} className="mt-0.5 shrink-0 text-accent" /> {m.match.reasons[0]}</p>}
                    {live && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {(phase === "live" || m.met.state !== "none") && <MetButton otherId={m.attendee.userId} otherName={u.name} eventId={event.id} initial={m.met} refresh />}
                        {m.met.state !== "met" && <Link href={`/messages/${m.attendee.userId}?event=${slug}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-separator-strong px-4 text-[13px] font-semibold transition hover:bg-sunken"><MessageCircle size={14} /> Message</Link>}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {phase === "upcoming" && <p className="border-t border-separator bg-sunken/60 px-5 py-3 text-[12px] text-tertiary">Once the event starts, tap “I met” as you meet each person. Your circle is done when everyone has met everyone.</p>}
        </section>
        <ChatPanel>
          <CircleChat circleId={mine.circle.id} circleName={mine.circle.name} meId={user.id} people={people}
            initial={messages.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString() }))} />
        </ChatPanel>
      </div>
    </Shell>
  );
}

function ChatPanel({ children }: { children: React.ReactNode }) {
  return (
    <section aria-label="Circle chat" className="flex h-[70dvh] min-h-[420px] flex-col overflow-hidden rounded-[28px] border border-separator bg-elevated shadow-sm lg:sticky lg:top-24">
      <div className="flex items-center gap-2 border-b border-separator px-4 py-3 text-[15px] font-semibold"><MessageCircle size={16} className="text-accent" /> Circle chat</div>
      {children}
    </section>
  );
}
