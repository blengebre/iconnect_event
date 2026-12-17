import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import type { Metadata } from "next";
import { CalendarDays, MapPin, Users, ArrowRight, Megaphone, Clock, QrCode, Settings, ExternalLink, Sparkles, Briefcase, Lock, BarChart3 } from "lucide-react";
import { db } from "@/lib/db";
import { getEventContext, getAttendees } from "@/lib/events";
import { categoryLabel } from "@/lib/constants";
import { CategoryIcon } from "@/components/category-icon";
import { appUrl, eventPhase, formatEventDate, formatTime, googleCalendarUrl, parseList, relativeTime, pluralize } from "@/lib/utils";
import { Shell } from "@/components/nav/shell";
import { Button } from "@/components/ui/button";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Avatar, AvatarStack } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { ShareButton } from "@/components/event/share";
import { AddToCalendar } from "@/components/event/calendar-menu";
import { EventTabs } from "@/components/event/event-tabs";
import { FlashToast } from "@/components/event/toasts";
import { PersonCard } from "@/components/person-card";
import { rankMatches, toMatchProfile } from "@/lib/matching";
import { LeaveButton } from "@/components/event/leave-button";
import { rolePlural } from "@/lib/constants";
import { meetingStates } from "@/lib/meetings";
import { GoalTracker } from "@/components/goal-tracker";
import { getFive } from "@/lib/five";
import { FiveToMeet } from "@/components/five/five-to-meet";
import { getMyCircle } from "@/lib/circles";
import { YourCircleCard } from "@/components/circles/your-circle";
import { ScoreStrip } from "@/components/circles/challenges";
import { RoundWatcher } from "@/components/circles/round-clock";
import { getStandings, standingFor } from "@/lib/challenges";
import { OutcomePrompt } from "@/components/prompts";
import { TonightStrip, type TonightItem } from "@/components/event/tonight-strip";
import { getQuestions } from "@/lib/questions";
import { MessageCircleQuestion, ArrowBigUp, PencilLine } from "lucide-react";
import { AskForm } from "@/components/questions/ask-form";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return { title: "Event not found" };
  const desc = event.tagline || event.description.slice(0, 160);
  return {
    title: event.title,
    description: desc,
    openGraph: { title: event.title, description: `${formatEventDate(event.startsAt, event.endsAt)} · ${event.venue}, ${event.city}. ${desc}`, type: "website", url: appUrl(`/e/${slug}`) },
    twitter: { card: "summary_large_image", title: event.title, description: desc },
  };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx || (!ctx.event.isPublished && !ctx.isOrganizer)) notFound();
  const { event, user, attendance, isOrganizer, isAttendee } = ctx;
  const phase = eventPhase(event.startsAt, event.endsAt);
  const url = appUrl(`/e/${event.slug}`);
  const [attendees, announcements, agenda] = await Promise.all([
    getAttendees(event.id),
    isAttendee ? db.announcement.findMany({ where: { eventId: event.id }, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], take: 5 }) : [],
    db.agendaItem.findMany({ where: { eventId: event.id }, orderBy: { startsAt: "asc" } }),
  ]);
  const counts = {
    hiring: attendees.filter((a) => a.user.status === "HIRING").length,
    open: attendees.filter((a) => a.user.status === "OPEN_TO_WORK").length,
    raising: attendees.filter((a) => a.user.status === "RAISING").length,
    investing: attendees.filter((a) => a.user.status === "INVESTING").length,
    checkedIn: attendees.filter((a) => a.checkedInAt).length,
  };
  const topRoles = Object.entries(attendees.flatMap((a) => parseList(a.user.roles)).reduce<Record<string, number>>((m, r) => ((m[r] = (m[r] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const tags = parseList(event.tags);
  const full = Boolean(event.capacity && event._count.attendances >= event.capacity);

  // Personal suggestions for attendees (top 3)
  let suggestions: ReturnType<typeof rankMatches> = [];
  if (isAttendee && user) {
    const me = toMatchProfile(user, attendance);
    const others = attendees.filter((a) => a.userId !== user.id).map((a) => toMatchProfile(a.user, a));
    suggestions = rankMatches(me, others).slice(0, 3);
  }
  const byId = new Map(attendees.map((a) => [a.userId, a]));
  const isGuest = isAttendee && !isOrganizer && user && attendance;
  const [met, topQuestions, five, circle] = await Promise.all([
    isGuest ? meetingStates(user.id, event.id) : null,
    isAttendee ? getQuestions(event.id, "STAGE").then((qs) => qs.filter((q) => !q.answeredAt).slice(0, 3)) : [],
    isGuest ? getFive(user, attendance, event) : null,
    isGuest ? getMyCircle(user, event) : null,
  ]);
  // Points and place in the room (computed after getMyCircle, which may have just seated this guest).
  const standing = circle && user ? standingFor(await getStandings(event), user.id) : null;
  const metCount = met ? [...met.values()].filter((m) => m.state === "met").length : 0;
  const waiting = met ? [...met.values()].filter((m) => m.state === "waiting").length : 0;

  // A light day-of checklist for guests, built from state we already loaded.
  const tonightItems: TonightItem[] = isGuest && phase === "live" ? [
    { id: "checkin", label: attendance.checkedInAt ? "Checked in" : "Check in at the door", done: Boolean(attendance.checkedInAt), xp: 10, href: `/e/${event.slug}/pass` },
    five?.picks.length
      ? { id: "meet", label: `Meet your ${five.picks.length} to meet`, done: five.metCount >= five.picks.length, progress: [five.metCount, five.picks.length], xp: 10, href: `/e/${event.slug}/matches` }
      : { id: "meet", label: "Meet someone new", done: metCount >= 1, xp: 10, href: `/e/${event.slug}/matches` },
    ...(event.circlesEnabled && circle && circle.mates.length > 0
      ? [{ id: "circle", label: "Meet your circle", done: circle.metCount >= circle.mates.length, progress: [circle.metCount, circle.mates.length] as [number, number], xp: 25, href: `/e/${event.slug}/circle` }]
      : []),
  ] : [];

  return (
    <Shell wide>
      <Suspense><FlashToast /></Suspense>
      {/* Hero */}
      <div className="-mx-4 -mt-6 sm:-mx-6">
        <div className="relative h-[54vh] min-h-[380px] max-h-[560px] overflow-hidden">
          <Image src={event.coverImage} alt="" fill priority sizes="100vw" className="object-cover brightness-[0.95]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/5" />
          <div className="absolute inset-x-0 bottom-0">
            <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 sm:pb-10">
              <div className="animate-fade-up max-w-3xl text-white">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-bold uppercase tracking-[0.06em] text-white"><CategoryIcon id={event.category} size={12} /> {categoryLabel(event.category)}</span>
                  {phase === "live" && <Badge tone="red" className="live-dot bg-white text-red">Happening now</Badge>}
                  {phase === "past" && <Badge className="bg-white/15 text-white">This event has ended</Badge>}
                  {full && phase !== "past" && <Badge className="bg-white/15 text-white">Full</Badge>}
                </div>
                <h1 className="text-[40px] font-extrabold leading-[0.93] tracking-[-0.05em] sm:text-[72px]">{event.title}</h1>
                {event.tagline && <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-white/80 sm:text-[20px]">{event.tagline}</p>}
                <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-white/85 sm:text-[15px]">
                  <span className="inline-flex items-center gap-1.5"><CalendarDays size={16} /> {formatEventDate(event.startsAt, event.endsAt)}</span>
                  <span className="inline-flex items-center gap-1.5"><MapPin size={16} /> {event.venue}, {event.city}</span>
                  <span className="inline-flex items-center gap-1.5"><Users size={16} /> {pluralize(event._count.attendances, "person", "people")} going</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        {isAttendee && (
          <div className="chrome sticky top-[68px] z-30 border-b border-separator">
            <div className="mx-auto max-w-7xl px-4 sm:px-6"><EventTabs slug={event.slug} active="overview" guests={event._count.attendances} pendingIntro={suggestions.length} circles={event.circlesEnabled} /></div>
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-10">
          {/* Attendee greeting */}
          {isAttendee && user && (
            <section className="animate-fade-up rounded-[28px] bg-accent-tint p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Avatar name={user.name} src={user.image} size={44} />
                  <div>
                    <div className="text-[16px] font-semibold">{isOrganizer ? "You're hosting this event" : `You're in, ${user.name.split(" ")[0]}`}</div>
                    <div className="text-[13px] text-secondary">{attendance?.checkedInAt ? "Checked in · " : ""}{five?.picks.length ? (five.metCount ? `${five.metCount} of your ${five.picks.length} to meet, met` : `Your ${five.picks.length} to meet are ready`) : suggestions.length ? `${suggestions.length} people we think you should meet` : "Explore who's here"}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button href={`/e/${event.slug}/matches`} size="sm"><Sparkles size={15} /> See who to meet</Button>
                  {isOrganizer && <Button href={`/dashboard/${event.slug}`} size="sm" variant="outline"><Settings size={15} /> Manage</Button>}
                  {isGuest && circle && <Button href={`/e/${event.slug}/circle`} size="sm" variant="outline">My circle · {circle.circle.name}</Button>}
                  {isGuest && phase !== "past" && <Button href={`/e/${event.slug}/join?edit=1`} size="sm" variant="ghost"><PencilLine size={15} /> My answers</Button>}
                  {phase === "past" && <Button href={`/e/${event.slug}/recap`} size="sm" variant="outline"><BarChart3 size={15} /> View recap</Button>}
                </div>
              </div>
            </section>
          )}

          {isGuest && phase === "past" && (
            <>
              <OutcomePrompt eventId={event.id} eventTitle={event.title} goal={attendance.intent} dismissible={false} initial={{ outcome: attendance.outcome, note: attendance.outcomeNote }} />
              <Card className="overflow-hidden p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="eyebrow text-accent">Keep it going · this week</div>
                    <h2 className="mt-1 font-display text-[23px] font-extrabold tracking-[-0.03em]">What will you follow up on?</h2>
                    <p className="mt-1 max-w-2xl text-[14px] text-secondary">Share a next step, ask for help, or offer something useful. Attendees can respond from the room board and start a chat.</p>
                  </div>
                  <Button href={`/e/${event.slug}/questions?tab=room`} variant="secondary" size="sm">See room posts <ArrowRight size={14} /></Button>
                </div>
                {Date.now() <= event.endsAt.getTime() + 7 * 864e5 ? (
                  <div className="mt-4">
                    <AskForm slug={event.slug} kind="ROOM" agenda={[]} placeholder="This week I’m following up on… I could use help with… I can offer…" />
                  </div>
                ) : (
                  <p className="mt-4 rounded-2xl bg-sunken px-4 py-3 text-[14px] text-secondary">The event follow-up week has ended. Your circle chats are still open in Groups.</p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button href={`/e/${event.slug}/matches`} size="sm"><MessageCircleQuestion size={14} /> Follow up with matches</Button>
                  <Button href="/groups" variant="outline" size="sm"><Users size={14} /> Keep chatting in Groups</Button>
                </div>
              </Card>
            </>
          )}
          {isGuest && (phase !== "upcoming" || attendance.goalTarget) && (
            <GoalTracker slug={event.slug} met={metCount} target={attendance.goalTarget} intent={attendance.intent} live={phase !== "past"} pending={waiting} />
          )}
          {isGuest && !isOrganizer && phase === "upcoming" && (
            <Card className="overflow-hidden p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="eyebrow text-accent">Before we meet</div>
                  <h2 className="mt-1 font-display text-[23px] font-extrabold tracking-[-0.03em]">What would make this event useful for you?</h2>
                  <p className="mt-1 max-w-2xl text-[14px] text-secondary">Post what you hope to find or what you can offer. Other attendees can reply and start a conversation before event day.</p>
                </div>
                <Button href={`/e/${event.slug}/matches`} variant="secondary" size="sm"><Sparkles size={14} /> Preview your matches</Button>
              </div>
              <div className="mt-4">
                <AskForm slug={event.slug} kind="ROOM" agenda={[]} placeholder="I’m hoping to meet… I’m looking for… I can offer…" />
              </div>
              <Link href={`/e/${event.slug}/questions?tab=room`} className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-accent hover:underline">
                See what attendees are asking <ArrowRight size={13} />
              </Link>
            </Card>
          )}
          {tonightItems.length > 0 && <TonightStrip eventId={event.id} items={tonightItems} />}

          {/* Announcements */}
          {isAttendee && announcements.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 font-display text-[24px] font-extrabold tracking-[-0.04em]"><Megaphone size={18} className="text-accent" /> From the organizer</h2>
              <div className="space-y-2">
                {announcements.map((a) => (
                  <Card key={a.id} className="p-4">
                    <p className="whitespace-pre-wrap text-[15px]">{a.body}</p>
                    <div className="mt-1.5 text-[12px] text-tertiary">{a.pinned ? "Pinned · " : ""}{relativeTime(a.createdAt)}</div>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Your circle (guests, when the host turned circles on) */}
          {circle && circle.mates.length > 0 && (
            <YourCircleCard mine={circle} slug={event.slug}>
              {standing && <ScoreStrip slug={event.slug} {...standing} />}
            </YourCircleCard>
          )}
          {circle && <RoundWatcher slug={event.slug} round={circle.round} endsAt={circle.endsAt?.toISOString() ?? null} />}

          {/* Your 5 to meet (guests) */}
          {five && five.picks.length > 0 && <FiveToMeet five={five} slug={event.slug} eventId={event.id} phase={phase} />}

          {/* Suggestions preview (organizers) */}
          {isAttendee && !five?.picks.length && suggestions.length > 0 && (
            <section>
              <div className="mb-3 flex items-end justify-between">
                <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">People you should meet</h2>
                <Link href={`/e/${event.slug}/matches`} className="inline-flex items-center gap-1 text-[14px] font-medium text-accent hover:underline">See all <ArrowRight size={14} /></Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {suggestions.map((m) => { const a = byId.get(m.userId)!; return <PersonCard key={m.userId} compact person={a.user} href={`/u/${a.userId}?event=${event.slug}`} match={{ ...m, reasons: m.reasons.slice(0, 1) }} checkedIn={Boolean(a.checkedInAt)} />; })}
              </div>
            </section>
          )}

          {/* Questions preview */}
          {isAttendee && (
            <section>
              <div className="mb-3 flex items-end justify-between">
                <h2 className="flex items-center gap-2 font-display text-[24px] font-extrabold tracking-[-0.04em]"><MessageCircleQuestion size={20} className="text-accent" /> Top questions</h2>
                <Link href={`/e/${event.slug}/questions`} className="inline-flex items-center gap-1 text-[14px] font-medium text-accent hover:underline">{topQuestions.length ? "Vote & ask" : "Ask one"} <ArrowRight size={14} /></Link>
              </div>
              {topQuestions.length ? (
                <Card className="divide-y divide-separator">
                  {topQuestions.map((q) => (
                    <Link key={q.id} href={`/e/${event.slug}/questions`} className="flex items-start gap-3 p-4 hover:bg-sunken">
                      <span className="numeral flex w-10 shrink-0 flex-col items-center text-[18px] text-accent"><ArrowBigUp size={18} />{q.votes}</span>
                      <span className="text-[15px] font-medium leading-snug">{q.body}</span>
                    </Link>
                  ))}
                </Card>
              ) : (
                <Card className="p-5 text-[14px] text-secondary">No questions yet. Ask the speakers something — or ask the room for a hand.</Card>
              )}
            </section>
          )}

          {/* About */}
          <section>
            <h2 className="mb-3 font-display text-[24px] font-extrabold tracking-[-0.04em]">About this event</h2>
            <div className="prose-soft whitespace-pre-line text-[16px] leading-relaxed text-fg/90">{event.description}</div>
            {tags.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{tags.map((t) => <Badge key={t}>#{t}</Badge>)}</div>}
          </section>

          {/* Agenda */}
          {agenda.length > 0 && (
            <section>
              <h2 className="mb-3 font-display text-[24px] font-extrabold tracking-[-0.04em]">Agenda</h2>
              <Card className="divide-y divide-separator">
                {agenda.map((item) => {
                  const now = new Date();
                  const live = now >= item.startsAt && now <= item.endsAt;
                  return (
                    <div key={item.id} className="flex gap-4 p-4">
                      <div className="w-20 shrink-0 text-[13px] font-medium tabular-nums text-secondary"><Clock size={13} className="mr-1 inline" />{formatTime(item.startsAt)}</div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[15px] font-medium">{item.title}{live && <Badge tone="red" size="xs" className="live-dot">Now</Badge>}</div>
                        <div className="text-[13px] text-secondary">{[item.speaker, item.location].filter(Boolean).join(" · ")}</div>
                      </div>
                    </div>
                  );
                })}
              </Card>
            </section>
          )}

          {/* Who's coming */}
          <section>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">Who&apos;s coming</h2>
              {isAttendee && <Link href={`/e/${event.slug}/guests`} className="inline-flex items-center gap-1 text-[14px] font-medium text-accent hover:underline">Full guest list <ArrowRight size={14} /></Link>}
            </div>
            <Card className="p-5">
              <div className="flex flex-wrap items-center gap-4">
                <AvatarStack people={attendees.map((a) => a.user)} size={40} max={isAttendee ? 8 : 5} />
                <div className="text-[15px]">
                  <div className="font-semibold">{pluralize(event._count.attendances, "person", "people")} going{counts.checkedIn > 0 && <span className="font-normal text-secondary"> · {counts.checkedIn} checked in</span>}</div>
                  <div className="text-[13px] text-secondary">{topRoles.length ? topRoles.map(([r, n]) => `${n} ${rolePlural(r, n)}`).join(", ") : "Be the first to join"}</div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {counts.hiring > 0 && <Badge tone="blue"><Briefcase size={12} /> {counts.hiring} hiring</Badge>}
                {counts.open > 0 && <Badge tone="green"><Sparkles size={12} /> {counts.open} open to work</Badge>}
                {counts.raising > 0 && <Badge tone="orange">{counts.raising} raising</Badge>}
                {counts.investing > 0 && <Badge tone="purple">{counts.investing} investing</Badge>}
              </div>
              {!isAttendee && (
                <div className="mt-5 flex items-center gap-3 rounded-2xl bg-sunken p-4 text-[14px] text-secondary">
                  <Lock size={16} className="shrink-0" />
                  <span>Join to see the guest list and who you should meet.</span>
                </div>
              )}
              {isAttendee && (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {attendees.slice(0, 4).map((a) => (
                    <Link key={a.id} href={`/u/${a.userId}?event=${event.slug}`} className="flex items-center gap-3 rounded-2xl p-2 hover:bg-sunken">
                      <Avatar name={a.user.name} src={a.user.image} size={36} />
                      <div className="min-w-0 flex-1"><div className="truncate text-[14px] font-medium">{a.user.name}</div><div className="truncate text-[12px] text-secondary">{a.user.headline || a.user.title}</div></div>
                      <StatusBadge status={a.user.status} size="xs" />
                    </Link>
                  ))}
                </div>
              )}
            </Card>
          </section>

          {/* Location */}
          <section>
            <h2 className="mb-3 font-display text-[24px] font-extrabold tracking-[-0.04em]">Location</h2>
            <Card className="flex items-start justify-between gap-4 p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-tint text-red"><MapPin size={18} /></span>
                <div>
                  <div className="text-[16px] font-semibold">{event.venue}</div>
                  <div className="text-[14px] text-secondary">{[event.address, event.city].filter(Boolean).join(", ")}</div>
                </div>
              </div>
              <a href={event.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue}, ${event.city}`)}`} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 text-[14px] font-medium text-accent hover:underline">Open map <ExternalLink size={13} /></a>
            </Card>
          </section>

          {/* Organizer */}
          <section>
            <h2 className="mb-3 font-display text-[24px] font-extrabold tracking-[-0.04em]">Hosted by</h2>
            <Card className="flex items-center gap-4 p-5">
              <Avatar name={event.organizer.name} src={event.organizer.image} size={52} />
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-semibold">{event.organizer.name}</div>
                <div className="text-[14px] text-secondary">{event.organizer.headline || event.organizer.company}</div>
              </div>
              {isAttendee && !isOrganizer && <Button href={`/messages/${event.organizer.id}?event=${event.slug}`} size="sm" variant="secondary">Message</Button>}
            </Card>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="overflow-hidden p-6">
            {isAttendee ? (
              <>
                <div className="flex items-center gap-2 text-[15px] font-semibold text-accent"><span className="h-2 w-2 rounded-full bg-accent" /> {isOrganizer ? "You're the host" : "You're going"}</div>
                <p className="mt-1 text-[13px] text-secondary">Show your pass at the door, or scan the QR poster to check in.</p>
                <div className="mt-4 grid gap-2">
                  <Button href={`/e/${event.slug}/pass`} variant="primary"><QrCode size={16} /> Open my pass</Button>
                  <AddToCalendar icsUrl={`/e/${event.slug}/calendar.ics`} googleUrl={googleCalendarUrl(event)} />
                  <ShareButton url={url} title={event.title} text={event.tagline ?? undefined} variant="outline" label="Invite a friend" />
                </div>
                {!isOrganizer && phase !== "past" && <LeaveButton slug={event.slug} />}
              </>
            ) : (
              <>
                <div className="text-[22px] font-semibold tracking-tight">{phase === "past" ? "This event has ended" : full ? "This event is full" : "Join this event"}</div>
                <p className="mt-1 text-[14px] text-secondary">{phase === "past" ? "Thanks to everyone who came." : "Free · Takes 30 seconds · Your profile carries over to every event."}</p>
                {phase !== "past" && !full && (
                  <Button href={user ? `/e/${event.slug}/join` : `/signup?next=${encodeURIComponent(`/e/${event.slug}/join`)}`} size="lg" className="mt-4 w-full">{user ? "Join event" : "Sign up & join"} <ArrowRight size={16} /></Button>
                )}
                {!user && phase !== "past" && <p className="mt-2 text-center text-[13px] text-secondary">Have an account? <Link href={`/login?next=${encodeURIComponent(`/e/${event.slug}/join`)}`} className="font-medium text-accent">Log in</Link></p>}
                <div className="mt-4 grid gap-2">
                  <AddToCalendar icsUrl={`/e/${event.slug}/calendar.ics`} googleUrl={googleCalendarUrl(event)} />
                  <ShareButton url={url} title={event.title} text={event.tagline ?? undefined} variant="outline" />
                </div>
              </>
            )}
            <div className="mt-5 space-y-3 border-t border-separator pt-4 text-[14px]">
              <div className="flex gap-3"><CalendarDays size={18} className="shrink-0 text-secondary" /><div><div className="font-medium">{formatEventDate(event.startsAt, event.endsAt)}</div><div className="text-[13px] text-secondary">{event.startsAt.toLocaleDateString("en-US", { year: "numeric" })} · East Africa Time</div></div></div>
              <div className="flex gap-3"><MapPin size={18} className="shrink-0 text-secondary" /><div><div className="font-medium">{event.venue}</div><div className="text-[13px] text-secondary">{event.city}</div></div></div>
              <div className="flex gap-3"><Users size={18} className="shrink-0 text-secondary" /><div><div className="font-medium">{event._count.attendances} going{event.capacity ? ` · ${event.capacity} spots` : ""}</div>{event.capacity && <div className="mt-1.5 h-1.5 w-40 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (event._count.attendances / event.capacity) * 100)}%` }} /></div>}</div></div>
            </div>
          </Card>
        </aside>
      </div>
    </Shell>
  );
}
