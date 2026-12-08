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
import { CalendarDays, MessageCircle, Handshake, ArrowRight, Search, CircleDashed } from "lucide-react";
import { relativeTime, truncate, firstName } from "@/lib/utils";
import { CITIES, STATUSES } from "@/lib/constants";
import { StatusSwitcher } from "@/components/status-switcher";
import { FlashToast } from "@/components/event/toasts";
import { Suspense } from "react";
import { getPrompts } from "@/lib/prompts";
import { getUserStats, earnedBadges, giverScore, levelOf, profileStrength } from "@/lib/gamification";
import { LevelCard } from "@/components/levels";
import { RewardWatcher } from "@/components/reward/reward-watcher";
import { getGroups } from "@/lib/groups";
import { MetButton, KudosPicker } from "@/components/met-button";
import { OutcomePrompt, MeetupFollowup } from "@/components/prompts";
import { StrengthMeter } from "@/components/badges";
import { getFive } from "@/lib/five";
import { FiveCompact } from "@/components/five/five-to-meet";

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
  const [prompts, stats, allGroups] = await Promise.all([getPrompts(user.id), getUserStats(user.id), getGroups(user.id)]);
  const groups = allGroups.filter((g) => !g.hidden).slice(0, 3);
  const badges = earnedBadges(stats).filter((b) => b.earned);
  const level = levelOf(stats);
  const strength = profileStrength(user);
  const todo = prompts.confirmations.length + prompts.meetups.length + prompts.thank.length;
  const pastCount = await db.attendance.count({ where: { userId: user.id, event: { endsAt: { lt: new Date() } } } });
  // "Your 5 to meet" for the next event you're a guest at, from 3 days out until it ends.
  const now = new Date();
  const soon = myEvents.find((e) => e.organizerId !== user.id && e.startsAt.getTime() - now.getTime() < 3 * 86_400_000);
  const soonAttendance = soon ? await db.attendance.findUnique({ where: { userId_eventId: { userId: user.id, eventId: soon.id } } }) : null;
  const five = soon && soonAttendance ? await getFive(user, soonAttendance, soon) : null;
  const addisDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
  const fiveWhen = !soon ? "" : soon.startsAt <= now ? "Happening now" : addisDay(soon.startsAt) === addisDay(now) ? "Today" : addisDay(soon.startsAt) === addisDay(new Date(now.getTime() + 86_400_000)) ? "Tomorrow" : soon.startsAt.toLocaleDateString("en-US", { weekday: "long", timeZone: "Africa/Addis_Ababa" });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <Shell>
      <Suspense><FlashToast /></Suspense>
      <RewardWatcher userId={user.id} xp={level.xp} level={level.level} levelName={level.name} badges={badges.map((b) => ({ id: b.id, label: b.label, emoji: b.emoji }))} />

      <div className="mx-auto max-w-[1200px]">
        <section className="relative overflow-hidden rounded-[36px] bg-[#0a0a0b] text-white dark:ring-1 dark:ring-white/10">
          <div className="absolute -right-24 -top-28 h-[280px] w-[280px] rounded-full bg-accent/20 blur-[80px] sm:h-[360px] sm:w-[360px]" aria-hidden />
          <div className="absolute right-40 top-24 h-28 w-28 rounded-full bg-gold/15 blur-[40px] max-lg:hidden" aria-hidden />
          <div className="absolute -bottom-20 right-10 h-[200px] w-[200px] rounded-full bg-emerald/15 blur-[60px] max-sm:hidden" aria-hidden />
          <div className="relative px-6 py-9 sm:px-10 sm:py-11 lg:px-12">
            <p className="eyebrow text-gold">Your community</p>
            <h1 className="mt-3 max-w-[640px] text-[44px] font-extrabold leading-[0.92] tracking-[-0.05em] sm:text-[58px] lg:text-[68px]">{greeting},<br />{firstName(user.name)}.</h1>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[15px] text-white/70">
              <span>Right now you&apos;re</span>
              <StatusSwitcher current={user.status} options={STATUSES.map((s) => ({ id: s.id, label: s.label }))} />
            </div>

            <form action="/explore" className="mt-8 flex max-w-[680px] items-center gap-2 rounded-full bg-white/95 py-1.5 pl-5 pr-1.5 text-[#0f0e0d] shadow-[0_8px_32px_-4px_rgba(0,0,0,0.3)] backdrop-blur-sm">
              <Search size={18} className="shrink-0 text-[#8e8a83]" />
              <input name="q" aria-label="Search events" placeholder="Search events, venues, topics" className="h-10 w-full border-0 bg-transparent text-[15px] outline-none placeholder:text-[#8e8a83]" />
              <select name="city" aria-label="City" defaultValue={user.city ?? ""} className="hidden h-10 min-w-[150px] rounded-full border-0 bg-[#ecebe5] px-4 text-[14px] font-semibold outline-none sm:block">
                <option value="">Anywhere</option>
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <button className="focus-ring h-10 shrink-0 rounded-full bg-accent px-5 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-accent-hover">Search</button>
            </form>
          </div>
        </section>

        <div className="mt-10 grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-8">
            <section>
              <SectionTitle sub={myEvents.length ? "Here are the gatherings you’re joined to." : "Nothing on the calendar yet"} action={pastCount > 0 ? <span className="text-[13px] font-medium text-secondary">{pastCount} past</span> : undefined}>Your upcoming events</SectionTitle>

              {myEvents.length === 0 ? (
                <div>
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

            {five && soon && <FiveCompact five={five} slug={soon.slug} eventTitle={soon.title} when={fiveWhen} />}
            {discover.length > 0 && (
              <section>
                <SectionTitle action={<Link href="/explore" className="text-[14px] font-medium text-accent hover:underline">See all</Link>}>Happening soon</SectionTitle>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{discover.slice(0, 3).map((e) => <EventCard key={e.id} event={e} size="sm" />)}</div>
              </section>
            )}
            {prompts.outcomes.map((a) => (
              <OutcomePrompt key={a.id} eventId={a.event.id} eventTitle={a.event.title} goal={a.intent} />
            ))}
            {todo > 0 && (
              <section>
                <SectionTitle sub="One tap each — confirmed meetings count toward your goals and badges.">Who you met</SectionTitle>
                <Card className="divide-y divide-separator">
                  {prompts.confirmations.map((m) => (
                    <div key={m.id} className="flex flex-wrap items-center gap-3 p-4">
                      <Avatar name={m.requester.name} src={m.requester.image} size={40} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold"><Link href={`/u/${m.requester.id}`} className="hover:underline">{m.requester.name}</Link> says you met</div>
                        <div className="truncate text-[13px] text-secondary">{m.event?.title ?? "At an event"} · {relativeTime(m.createdAt)}</div>
                      </div>
                      {m.eventId && <MetButton otherId={m.requester.id} otherName={m.requester.name} eventId={m.eventId} initial={{ meetingId: m.id, state: "confirm", kudos: null }} />}
                    </div>
                  ))}
                  {prompts.thank.map((m) => (
                    <div key={m.id} className="flex flex-wrap items-center gap-3 p-4">
                      <Avatar name={m.person.name} src={m.person.image} size={40} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-semibold">You met <Link href={`/u/${m.person.id}`} className="hover:underline">{m.person.name}</Link> — say thanks?</div>
                        <div className="truncate text-[13px] text-secondary">{m.event?.title ?? "At an event"} · kudos raise their giver score</div>
                      </div>
                      <KudosPicker meetingId={m.id} name={firstName(m.person.name)} given={null} />
                    </div>
                  ))}
                  {prompts.meetups.map((m) => (
                    <div key={m.id} className="flex flex-wrap items-center gap-3 p-4">
                      <Avatar name={m.other.name} src={m.other.image} size={40} />
                      <div className="min-w-0 flex-1"><MeetupFollowup meetupId={m.id} name={m.other.name} spot={m.spot} /><div className="text-[13px] text-secondary">{m.event.title} · {relativeTime(m.proposedAt)}</div></div>
                    </div>
                  ))}
                </Card>
              </section>
            )}
          </div>

          <aside className="space-y-4 pt-1">
            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-fg"><MessageCircle size={16} className="text-accent" /> Unread</h3>
                <Link href="/messages" className="text-[13px] font-medium text-accent hover:underline">All</Link>
              </div>
              {unread.length === 0 ? <p className="text-[14px] text-secondary">You&apos;re all caught up.</p> : (
                <ul className="space-y-2">{unread.map((m) => (
                  <li key={m.id}><Link href={`/messages/${m.sender.id}`} className="-mx-2 flex items-center gap-2.5 rounded-[12px] p-2 transition hover:bg-sunken"><Avatar name={m.sender.name} src={m.sender.image} size={34} /><div className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium text-fg">{m.sender.name}</div><div className="truncate text-[13px] text-secondary">{truncate(m.body, 48)}</div></div><span className="shrink-0 text-[11px] text-tertiary">{relativeTime(m.createdAt)}</span></Link></li>
                ))}</ul>
              )}
            </Card>

            {groups.length > 0 && (
              <Card className="p-4" data-home-groups>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 text-[15px] font-semibold text-fg"><CircleDashed size={16} className="text-accent" /> Your groups</h3>
                  <Link href="/groups" className="text-[13px] font-medium text-accent hover:underline">All</Link>
                </div>
                <ul className="space-y-2">{groups.map((g) => (
                  <li key={g.id}><Link href={`/groups/${g.id}`} className="-mx-2 flex items-center gap-2.5 rounded-[12px] p-2 transition hover:bg-sunken">
                    <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-accent-tint text-[13px] font-bold text-accent">{g.people.length}</span>
                    <div className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium text-fg">{g.name} <span className="text-[11px] font-normal text-secondary">· {g.event.title}</span></div><div className="truncate text-[13px] text-secondary">{g.last ? `${g.last.mine ? "You" : g.last.sender.split(" ")[0]}: ${truncate(g.last.body, 40)}` : "Say hello"}</div></div>
                    {g.unread > 0 && <span className="min-w-[20px] shrink-0 rounded-full bg-accent px-1.5 py-0.5 text-center text-[11px] font-bold text-white">{g.unread}</span>}
                  </Link></li>
                ))}</ul>
              </Card>
            )}

            <Card className="p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-[15px] font-semibold text-fg"><Handshake size={16} className="text-accent" /> Meetups</h3>
                <Link href="/meetups" className="text-[13px] font-medium text-accent hover:underline">All</Link>
              </div>
              {meetups.length === 0 ? <p className="text-[14px] text-secondary">No meetups planned. Propose one from someone&apos;s profile.</p> : (
                <ul className="space-y-2">{meetups.map((m) => { const other = m.fromId === user.id ? m.to : m.from; return (
                  <li key={m.id}><Link href="/meetups" className="-mx-2 flex items-center gap-2.5 rounded-[12px] p-2 transition hover:bg-sunken"><Avatar name={other.name} src={other.image} size={34} /><div className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium text-fg">{other.name} <span className="text-[11px] font-normal text-secondary">{m.status === "PENDING" ? "wants to meet" : "confirmed"}</span></div><div className="truncate text-[13px] text-secondary">{m.spot} · {m.proposedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</div></div></Link></li>
                ); })}</ul>
              )}
            </Card>

            {hosting.length > 0 && (
              <Card className="p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="text-[15px] font-semibold text-fg">You&apos;re hosting</h3>
                  <Link href="/me/events" className="text-[13px] font-medium text-accent hover:underline">All</Link>
                </div>
                <ul className="space-y-2">{hosting.map((e) => <li key={e.id}><Link href={`/dashboard/${e.slug}`} className="-mx-2 block rounded-[12px] p-2 transition hover:bg-sunken"><div className="truncate text-[14px] font-medium text-fg">{e.title}</div><div className="text-[13px] text-secondary">{e._count.attendances} going · {e.startsAt.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div></Link></li>)}</ul>
              </Card>
            )}

            <Card className="overflow-hidden">
              <div className="flex items-center gap-3 p-4">
                <Avatar name={user.name} src={user.image} size={44} />
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-semibold text-fg">{user.name}</div>
                  <div className="mt-1"><StatusBadge status={user.status} size="xs" showNetworking /></div>
                </div>
              </div>
              <div className="border-t border-separator p-4"><LevelCard level={level} streak={stats.streak} self compact /></div>
              <div className="grid grid-cols-3 divide-x divide-separator border-y border-separator text-center">
                {[["Giver score", giverScore(stats)], ["Met", stats.meetings], ["Badges", badges.length]].map(([l, v]) => (
                  <div key={l as string} className="px-1 py-3"><div className="numeral text-[22px] leading-none">{v}</div><div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-tertiary">{l}</div></div>
                ))}
              </div>
              <div className="p-4">
                {badges.length > 0 && <div className="mb-3 flex flex-wrap gap-1.5">{badges.map((b) => <span key={b.id} title={b.hint} className="rounded-full bg-sunken px-2 py-1 text-[12px] font-semibold">{b.emoji} {b.label}</span>)}</div>}
                <StrengthMeter {...strength} />
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button href="/me" variant="secondary" size="sm" className="justify-center">Edit profile</Button>
                  <Button href={`/u/${user.id}`} variant="outline" size="sm" className="justify-center">Badges</Button>
                </div>
              </div>
            </Card>
          </aside>
        </div>
      </div>
    </Shell>
  );
}
