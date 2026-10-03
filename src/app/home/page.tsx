import Image from "next/image";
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
import { CalendarDays, MessageCircle, Handshake, ArrowRight, Search, MapPin, Plus, ChevronDown } from "lucide-react";
import { relativeTime, truncate, firstName, parseList } from "@/lib/utils";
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
  const pastCount = await db.attendance.count({ where: { userId: user.id, event: { endsAt: { lt: new Date() } } } });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <Shell>
      <Suspense><FlashToast /></Suspense>

      <div className="mx-auto max-w-[1200px]">
        <section className="relative overflow-hidden rounded-[28px] border border-[#d9cdb9] bg-[#efe8df] shadow-[0_10px_30px_rgba(37,26,19,0.04)]">
          <div className="absolute inset-0">
            <Image src="/images/covers/alx-crowd.jpg" alt="" fill className="object-cover opacity-[0.18]" priority />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(13,10,8,0.18),rgba(13,10,8,0.06),rgba(13,10,8,0.12))]" />
          </div>

          <div className="relative px-5 py-7 sm:px-8 sm:py-8 lg:px-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#705f53]">Community hub</p>
                <h1 className="mt-3 text-[42px] font-medium leading-[0.96] tracking-[-0.05em] text-[#1d1714] sm:text-[52px] lg:text-[60px]">{greeting}, {firstName(user.name)}</h1>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[15px] text-[#4d443d]">
                  <span>Right now you&apos;re</span>
                  <StatusSwitcher current={user.status} options={STATUSES.map((s) => ({ id: s.id, label: s.label }))} />
                </div>
              </div>

              <div className="flex items-center gap-2 self-start lg:self-end">
                <Button href="/events/new" size="md" className="bg-[#677d62] hover:bg-[#536b50] text-white shadow-[0_10px_18px_rgba(103,125,98,0.18)]"><Plus size={16} /> Host an event</Button>
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center">
              <label className="flex flex-1 items-center gap-2 rounded-[14px] border border-[#d9cdb9] bg-[#fbf9f5]/85 px-3.5 py-3 shadow-[0_1px_0_rgba(23,18,15,0.02)] backdrop-blur-sm">
                <Search size={16} className="text-[#6e645e]" />
                <input aria-label="Search events or people" placeholder="Search events, people, topics" className="w-full border-0 bg-transparent text-[14px] text-[#1d1714] outline-none placeholder:text-[#7d7268]" />
              </label>

              <button type="button" className="flex items-center justify-between gap-2 rounded-[14px] border border-[#d9cdb9] bg-[#fbf9f5]/85 px-3.5 py-3 text-[14px] font-medium text-[#3f382f] shadow-[0_1px_0_rgba(23,18,15,0.02)] transition hover:bg-[#f3eee7]">
                <span className="inline-flex items-center gap-2"><MapPin size={15} className="text-[#6e645e]" /> Addis Ababa</span>
                <ChevronDown size={15} className="text-[#6e645e]" />
              </button>
            </div>
          </div>
        </section>

        <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-8">
            <section>
              <SectionTitle sub={myEvents.length ? "Here are the gatherings you’re joined to." : "Nothing on the calendar yet"} action={pastCount > 0 ? <span className="text-[13px] font-medium text-[#726862]">{pastCount} past</span> : undefined}>Your upcoming events</SectionTitle>

              {myEvents.length === 0 ? (
                <div className="rounded-[22px] border border-[#d9cdb9] bg-[#f3eee7] p-8 shadow-[0_1px_0_rgba(23,18,15,0.02)]">
                  <EmptyState
                    icon={<CalendarDays size={22} />}
                    title="No upcoming events yet"
                    body="Find nearby meetups, scan a QR at an event, or explore what’s happening around you."
                    action={<Button href="/explore" size="md">Explore events <ArrowRight size={15} /></Button>}
                  />
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">{myEvents.map((e, i) => <EventCard key={e.id} event={e} priority={i < 2} />)}</div>
              )}
            </section>

            {discover.length > 0 && (
              <section>
                <SectionTitle action={<Link href="/explore" className="text-[14px] font-medium text-[#5d725d] hover:underline">See all</Link>}>Happening soon</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{discover.slice(0, 3).map((e) => <EventCard key={e.id} event={e} size="sm" />)}</div>
              </section>
            )}
          </div>

          <aside className="space-y-4 pt-1">
            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#1d1714]"><MessageCircle size={16} className="text-[#5d725d]" /> Unread</h3>
                <Link href="/messages" className="text-[13px] font-medium text-[#5d725d] hover:underline">All</Link>
              </div>
              {unread.length === 0 ? <p className="text-[14px] text-[#5d544d]">You&apos;re all caught up.</p> : (
                <ul className="space-y-2">{unread.map((m) => (
                  <li key={m.id}><Link href={`/messages/${m.sender.id}`} className="-mx-2 flex items-center gap-2.5 rounded-[12px] p-2 transition hover:bg-[#efe8df]"><Avatar name={m.sender.name} src={m.sender.image} size={34} /><div className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium text-[#1d1714]">{m.sender.name}</div><div className="truncate text-[13px] text-[#5d544d]">{truncate(m.body, 48)}</div></div><span className="shrink-0 text-[11px] text-[#857a72]">{relativeTime(m.createdAt)}</span></Link></li>
                ))}</ul>
              )}
            </Card>

            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[#1d1714]"><Handshake size={16} className="text-[#5d725d]" /> Meetups</h3>
                <Link href="/meetups" className="text-[13px] font-medium text-[#5d725d] hover:underline">All</Link>
              </div>
              {meetups.length === 0 ? <p className="text-[14px] text-[#5d544d]">No meetups planned. Propose one from someone&apos;s profile.</p> : (
                <ul className="space-y-2">{meetups.map((m) => { const other = m.fromId === user.id ? m.to : m.from; return (
                  <li key={m.id}><Link href="/meetups" className="-mx-2 flex items-center gap-2.5 rounded-[12px] p-2 transition hover:bg-[#efe8df]"><Avatar name={other.name} src={other.image} size={34} /><div className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium text-[#1d1714]">{other.name} <span className="text-[11px] font-normal text-[#7a6f66]">{m.status === "PENDING" ? "wants to meet" : "confirmed"}</span></div><div className="truncate text-[13px] text-[#5d544d]">{m.spot} · {m.proposedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</div></div></Link></li>
                ); })}</ul>
              )}
            </Card>

            {hosting.length > 0 && (
              <Card className="p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="text-[15px] font-semibold text-[#1d1714]">You&apos;re hosting</h3>
                  <Link href="/me/events" className="text-[13px] font-medium text-[#5d725d] hover:underline">All</Link>
                </div>
                <ul className="space-y-2">{hosting.map((e) => <li key={e.id}><Link href={`/dashboard/${e.slug}`} className="-mx-2 block rounded-[12px] p-2 transition hover:bg-[#efe8df]"><div className="truncate text-[14px] font-medium text-[#1d1714]">{e.title}</div><div className="text-[13px] text-[#5d544d]">{e._count.attendances} going · {e.startsAt.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div></Link></li>)}</ul>
              </Card>
            )}

            <Card className="p-4">
              <div className="flex items-center gap-3">
                <Avatar name={user.name} src={user.image} size={44} />
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-semibold text-[#1d1714]">{user.name}</div>
                  <div className="mt-1"><StatusBadge status={user.status} size="xs" showNetworking /></div>
                </div>
              </div>
              <p className="mt-3 text-[13px] leading-5 text-[#5d544d]">{parseList(user.lookingFor).length ? `Looking to meet ${parseList(user.lookingFor).length} kinds of people.` : "Tell us who you want to meet to get better matches."}</p>
              <Button href="/me" variant="secondary" size="sm" className="mt-3 w-full justify-center">Edit profile</Button>
            </Card>
          </aside>
        </div>
      </div>
    </Shell>
  );
}
