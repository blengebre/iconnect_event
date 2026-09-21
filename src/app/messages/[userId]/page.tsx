import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { sharesEvent } from "@/actions/social";
import { Shell } from "@/components/nav/shell";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { ChatThread } from "@/components/chat-thread";
import { MeetupButton } from "@/components/meetup-button";
import { ArrowLeft } from "lucide-react";

function dayAgo() { return new Date(Date.now() - 864e5); }

export default async function ThreadPage({ params, searchParams }: { params: Promise<{ userId: string }>; searchParams: Promise<{ event?: string }> }) {
  const { userId } = await params;
  const { event: eventSlug } = await searchParams;
  const user = await requireUser(`/messages/${userId}`);
  if (userId === user.id) redirect("/messages");
  const other = await db.user.findUnique({ where: { id: userId }, select: { id: true, name: true, image: true, headline: true, status: true, title: true, company: true } });
  if (!other) notFound();
  if (!(await sharesEvent(user.id, other.id))) {
    return <Shell><div className="mx-auto max-w-md py-24 text-center"><h1 className="text-[22px] font-semibold">Not yet</h1><p className="mt-2 text-secondary">You can message people once you share an event with them.</p></div></Shell>;
  }
  const [messages, sharedEvents] = await Promise.all([
    db.message.findMany({ where: { OR: [{ senderId: user.id, recipientId: other.id }, { senderId: other.id, recipientId: user.id }] }, orderBy: { createdAt: "asc" }, take: 200 }),
    db.event.findMany({ where: { attendances: { some: { userId: other.id } }, AND: { attendances: { some: { userId: user.id } } }, endsAt: { gte: dayAgo() } }, orderBy: { startsAt: "asc" }, select: { id: true, slug: true, title: true, startsAt: true, endsAt: true } }),
  ]);
  await db.message.updateMany({ where: { senderId: other.id, recipientId: user.id, readAt: null }, data: { readAt: new Date() } });
  const ctxEvent = sharedEvents.find((e) => e.slug === eventSlug) ?? sharedEvents[0] ?? null;

  return (
    <Shell footer={false}>
      <div className="mx-auto flex h-[calc(100dvh-8.5rem)] max-w-2xl flex-col md:h-[calc(100dvh-6.5rem)]">
        <div className="flex items-center gap-3 border-b border-separator pb-3">
          <Link href="/messages" className="rounded-full p-1.5 text-secondary hover:bg-sunken hover:text-fg md:hidden" aria-label="Back"><ArrowLeft size={20} /></Link>
          <Link href={`/u/${other.id}${ctxEvent ? `?event=${ctxEvent.slug}` : ""}`} className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar name={other.name} src={other.image} size={42} />
            <div className="min-w-0">
              <div className="flex items-center gap-2"><span className="truncate text-[16px] font-semibold">{other.name}</span><StatusBadge status={other.status} size="xs" /></div>
              <div className="truncate text-[13px] text-secondary">{other.headline || [other.title, other.company].filter(Boolean).join(" · ")}</div>
            </div>
          </Link>
          {ctxEvent && <MeetupButton toId={other.id} toName={other.name} eventId={ctxEvent.id} eventStart={ctxEvent.startsAt.toISOString()} eventEnd={ctxEvent.endsAt.toISOString()} />}
        </div>
        <ChatThread meId={user.id} otherId={other.id} otherName={other.name} otherImage={other.image} eventId={ctxEvent?.id ?? null}
          initial={messages.map((m) => ({ id: m.id, senderId: m.senderId, body: m.body, createdAt: m.createdAt.toISOString() }))} />
      </div>
    </Shell>
  );
}
