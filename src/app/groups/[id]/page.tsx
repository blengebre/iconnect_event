import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, MessageCircle } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { circleAccess } from "@/lib/circles";
import { groupPeople, loadCircleMessages, markGroupRead } from "@/lib/groups";
import { formatShortDate } from "@/lib/utils";
import { Shell } from "@/components/nav/shell";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CircleChat } from "@/components/circles/circle-chat";
import { HideGroupButton } from "@/components/groups/hide-button";

export const metadata = { title: "Group" };

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/groups/${id}`)}`);
  const access = await circleAccess(id, user.id);
  if (!access) notFound();
  // Hosts look into circles from their console.
  if (access.host) redirect(`/e/${access.circle.event.slug}/circle?c=${id}`);
  const { circle } = access;

  const [event, people, messages, read] = await Promise.all([
    db.event.findUniqueOrThrow({ where: { id: circle.eventId }, select: { slug: true, title: true, startsAt: true, endsAt: true, circleRound: true, organizer: { select: { id: true, name: true, image: true } } } }),
    groupPeople(id),
    loadCircleMessages(id),
    db.circleRead.findUnique({ where: { circleId_userId: { circleId: id, userId: user.id } } }),
  ]);
  await markGroupRead(id, user.id);
  const others = people.filter((p) => p.id !== user.id);
  const chatPeople = Object.fromEntries([
    ...messages.map((m) => [m.sender.id, { name: m.sender.name, image: m.sender.image, host: m.sender.id === event.organizer.id }] as const),
    ...people.map((p) => [p.id, { name: p.name, image: p.image ?? null }] as const),
    [event.organizer.id, { name: event.organizer.name, image: event.organizer.image ?? null, host: true }] as const,
  ]);
  const live = event.endsAt > new Date();

  return (
    <Shell wide>
      <Link href="/groups" className="mb-4 inline-flex items-center gap-1 text-[14px] font-medium text-accent hover:underline"><ArrowLeft size={14} /> All groups</Link>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 space-y-4">
          <Card className="p-5">
            <div className="eyebrow text-accent">Group{circle.round > 1 ? ` · round ${circle.round}` : ""}</div>
            <h1 className="mt-1 font-display text-[32px] font-extrabold leading-tight tracking-[-0.04em]">{circle.name}</h1>
            <Link href={`/e/${event.slug}`} className="mt-1 inline-flex items-center gap-1.5 text-[14px] text-secondary hover:text-fg hover:underline"><CalendarDays size={14} /> {event.title} · {formatShortDate(event.startsAt)}</Link>
            <div className="mt-4 flex flex-wrap gap-2">
              {live && <Link href={`/e/${event.slug}/circle`} className="inline-flex h-9 items-center rounded-full bg-accent-tint px-4 text-[13px] font-semibold text-accent">Open at the event</Link>}
              <HideGroupButton circleId={id} hidden={Boolean(read?.hidden)} after={read?.hidden ? undefined : "/groups"} />
            </div>
          </Card>
          <Card className="divide-y divide-separator" data-group-people>
            {others.map((p) => (
              <div key={p.id} className="flex items-center gap-3 p-4">
                <Link href={`/u/${p.id}`} className="shrink-0"><Avatar name={p.name} src={p.image} size={44} /></Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><Link href={`/u/${p.id}`} className="truncate text-[15px] font-semibold hover:underline">{p.name}</Link><StatusBadge status={p.status} size="xs" /></div>
                  <div className="truncate text-[13px] text-secondary">{p.headline || [p.title, p.company].filter(Boolean).join(" · ")}</div>
                </div>
                <Link href={`/messages/${p.id}`} aria-label={`Message ${p.name}`} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-separator-strong transition hover:bg-sunken"><MessageCircle size={15} /></Link>
              </div>
            ))}
          </Card>
        </div>
        <section aria-label="Group chat" className="flex h-[72dvh] min-h-[420px] flex-col overflow-hidden rounded-[28px] border border-separator bg-elevated shadow-sm lg:sticky lg:top-24">
          <div className="flex items-center gap-2 border-b border-separator px-4 py-3 text-[15px] font-semibold"><MessageCircle size={16} className="text-accent" /> {circle.name} chat</div>
          <CircleChat circleId={id} circleName={circle.name} meId={user.id} people={chatPeople}
            initial={messages.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString() }))} />
        </section>
      </div>
    </Shell>
  );
}
