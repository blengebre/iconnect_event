import Link from "next/link";
import { requireOnboardedUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell } from "@/components/nav/shell";
import { EventCard } from "@/components/event/event-card";
import { Card, EmptyState, SectionTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { upcomingEventsWhere } from "@/lib/events";
import { CalendarDays, MessageCircle, Handshake, Plus, ArrowRight, Sparkles, QrCode } from "lucide-react";
import { eventPhase, relativeTime, truncate, firstName, parseList } from "@/lib/utils";
import { STATUSES } from "@/lib/constants";
import { StatusSwitcher } from "@/components/status-switcher";
import { FlashToast } from "@/components/event/toasts";
import { Suspense } from "react";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const user = await requireOnboardedUser("/home");
  const [myEvents, hosting, unread, meetups, discover] = await Promise.all([
    db.event.findMany({ where: { attendances: { some: { userId: user.id } }, endsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, include: { _count: { select: { attendances: true } }, attendances: { take: 4, include: { user: { select: { name: true, image: true } } } } } }),
    db.event.findMany({ where: { organizerId: user.id }, orderBy: { startsAt: "desc" }, take: 3, include: { _count: { select: { attendances: true } } } }),
    db.message.findMany({ where: { recipientId: user.id, readAt: null }, orderBy: { createdAt: "desc" }, take: 4, include: { sender: { select: { id: true, name: true, image: true } } } }),
    db.meetupRequest.findMany({ where: { OR: [{ toId: user.id, status: "PENDING" }, { fromId: user.id, status: "ACCEPTED", proposedAt: { gte: new Date() } }, { toId: user.id, status: "ACCEPTED", proposedAt: { gte: new Date() } }] }, orderBy: { proposedAt: "asc" }, take: 4, include: { from: { select: { id: true, name: true, image: true } }, to: { select: { id: true, name: true, image: true } }, event: { select: { slug: true, title: true } } } }),
    db.event.findMany({ where: { ...upcomingEventsWhere(), attendances: { none: { userId: user.id } } }, orderBy: { startsAt: "asc" }, take: 6, include: { _count: { select: { attendances: true } }, attendances: { take: 4, include: { user: { select: { name: true, image: true } } } } } }),
  ]);
  const live = myEvents.filter((e) => eventPhase(e.startsAt, e.endsAt) === "live");
  const pastCount = await db.attendance.count({ where: { userId: user.id, event: { endsAt: { lt: new Date() } } } });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <Shell>
      <Suspense><FlashToast /></Suspense>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-semibold tracking-tight">{greeting}, {firstName(user.name)}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-[15px] text-secondary">
            Right now you&apos;re <StatusSwitcher current={user.status} options={STATUSES.map((s) => ({ id: s.id, label: s.label }))} />
          </p>
        </div>
        <div className="flex gap-2">
          <Button href="/explore" variant="secondary">Explore</Button>
          <Button href="/events/new"><Plus size={16} /> Host an event</Button>
        </div>
      </div>

      {live.length > 0 && (
        <section className="mb-8 space-y-3">
          {live.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-red/20 bg-red-tint p-5">
              <div>
                <div className="live-dot text-[12px] font-semibold uppercase tracking-wide text-red">Happening now</div>
                <div className="mt-1 text-[20px] font-semibold tracking-tight">{e.title}</div>
                <div className="text-[14px] text-secondary">{e._count.attendances} people · {e.venue}</div>
              </div>
              <div className="flex gap-2">
                <Button href={`/e/${e.slug}/matches`} size="sm"><Sparkles size={15} /> Who to meet</Button>
                <Button href={`/e/${e.slug}/pass`} size="sm" variant="outline"><QrCode size={15} /> My pass</Button>
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-10">
          <section>
            <SectionTitle sub={myEvents.length ? undefined : "Nothing on the calendar yet"} action={pastCount > 0 ? <span className="text-[13px] text-tertiary">{pastCount} past</span> : undefined}>Your upcoming events</SectionTitle>
            {myEvents.length === 0 ? (
              <EmptyState icon={<CalendarDays size={22} />} title="Join your first event" body="Scan a QR poster at a venue, open an invite link, or pick one below." action={<Button href="/explore">Explore events <ArrowRight size={15} /></Button>} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">{myEvents.map((e, i) => <EventCard key={e.id} event={e} priority={i < 2} />)}</div>
            )}
          </section>
          {discover.length > 0 && (
            <section>
              <SectionTitle action={<Link href="/explore" className="text-[14px] font-medium text-accent hover:underline">See all</Link>}>Happening soon</SectionTitle>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{discover.slice(0, 3).map((e) => <EventCard key={e.id} event={e} size="sm" />)}</div>
            </section>
          )}
        </div>
        <aside className="space-y-6">
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between"><h3 className="flex items-center gap-1.5 text-[15px] font-semibold"><MessageCircle size={16} className="text-accent" /> Unread</h3><Link href="/messages" className="text-[13px] font-medium text-accent hover:underline">All</Link></div>
            {unread.length === 0 ? <p className="text-[14px] text-secondary">You&apos;re all caught up.</p> : (
              <ul className="space-y-1">{unread.map((m) => (
                <li key={m.id}><Link href={`/messages/${m.sender.id}`} className="-mx-2 flex items-center gap-2.5 rounded-xl p-2 hover:bg-sunken"><Avatar name={m.sender.name} src={m.sender.image} size={34} /><div className="min-w-0"><div className="truncate text-[14px] font-medium">{m.sender.name}</div><div className="truncate text-[13px] text-secondary">{truncate(m.body, 48)}</div></div><span className="ml-auto shrink-0 text-[11px] text-tertiary">{relativeTime(m.createdAt)}</span></Link></li>
              ))}</ul>
            )}
          </Card>
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between"><h3 className="flex items-center gap-1.5 text-[15px] font-semibold"><Handshake size={16} className="text-accent" /> Meetups</h3><Link href="/meetups" className="text-[13px] font-medium text-accent hover:underline">All</Link></div>
            {meetups.length === 0 ? <p className="text-[14px] text-secondary">No meetups planned. Propose one from someone&apos;s profile.</p> : (
              <ul className="space-y-1">{meetups.map((m) => { const other = m.fromId === user.id ? m.to : m.from; return (
                <li key={m.id}><Link href="/meetups" className="-mx-2 flex items-center gap-2.5 rounded-xl p-2 hover:bg-sunken"><Avatar name={other.name} src={other.image} size={34} /><div className="min-w-0"><div className="truncate text-[14px] font-medium">{other.name} <span className="text-[11px] font-normal text-secondary">{m.status === "PENDING" ? "· wants to meet" : "· confirmed"}</span></div><div className="truncate text-[13px] text-secondary">{m.spot} · {m.proposedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</div></div></Link></li>
              ); })}</ul>
            )}
          </Card>
          {hosting.length > 0 && (
            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between"><h3 className="text-[15px] font-semibold">You&apos;re hosting</h3><Link href="/me/events" className="text-[13px] font-medium text-accent hover:underline">All</Link></div>
              <ul className="space-y-1">{hosting.map((e) => <li key={e.id}><Link href={`/dashboard/${e.slug}`} className="-mx-2 block rounded-xl p-2 hover:bg-sunken"><div className="truncate text-[14px] font-medium">{e.title}</div><div className="text-[13px] text-secondary">{e._count.attendances} going · {e.startsAt.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div></Link></li>)}</ul>
            </Card>
          )}
          <Card className="p-4">
            <div className="flex items-center gap-3"><Avatar name={user.name} src={user.image} size={44} /><div className="min-w-0"><div className="truncate text-[14px] font-semibold">{user.name}</div><StatusBadge status={user.status} size="xs" showNetworking /></div></div>
            <p className="mt-3 text-[13px] text-secondary">{parseList(user.lookingFor).length ? `Looking to meet ${parseList(user.lookingFor).length} kinds of people.` : "Tell us who you want to meet to get better matches."}</p>
            <Button href="/me" variant="secondary" size="sm" className="mt-3 w-full">Edit profile</Button>
          </Card>
        </aside>
      </div>
    </Shell>
  );
}
