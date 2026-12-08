import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { sharesEvent } from "@/actions/social";
import { Shell } from "@/components/nav/shell";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { parseList, formatShortDate } from "@/lib/utils";
import { lookingForLabel } from "@/lib/constants";
import { MapPin, Building2, Globe, Link2, MessageCircle, Handshake, Pencil, CalendarDays, AtSign, Phone } from "lucide-react";
import { ConnectionControls } from "@/components/connection-controls";
import { MeetupButton } from "@/components/meetup-button";
import { rankMatches, toMatchProfile } from "@/lib/matching";
import { SO_ANSWERS, answerText, parseAnswers, parseJoinQuestions } from "@/lib/constants";
import { SeekOfferView } from "@/components/so/seek-offer-view";
import { getUserStats, earnedBadges, giverScore, levelOf, profileStrength } from "@/lib/gamification";
import { LevelCard, LevelChip } from "@/components/levels";
import { BadgeShelf, StrengthMeter } from "@/components/badges";
import { meetingStates, NO_MEETING } from "@/lib/meetings";
import { MetButton } from "@/components/met-button";

export default async function ProfilePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ event?: string }> }) {
  const { id } = await params;
  const { event: eventSlug } = await searchParams;
  const viewer = await getCurrentUser();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(`/u/${id}${eventSlug ? `?event=${eventSlug}` : ""}`)}`);
  const person = await db.user.findUnique({ where: { id } });
  if (!person) notFound();
  const isSelf = viewer.id === person.id;
  const allowed = isSelf || (await sharesEvent(viewer.id, person.id));
  if (!allowed) {
    return (
      <Shell><div className="mx-auto max-w-md py-24 text-center"><Avatar name={person.name} src={person.image} size={80} className="mx-auto" /><h1 className="mt-4 text-[24px] font-semibold">{person.name}</h1><p className="mt-2 text-secondary">You can see full profiles of people you share an event with.</p><Button href="/explore" className="mt-6">Explore events</Button></div></Shell>
    );
  }

  const [sharedEvents, connection, contextEvent] = await Promise.all([
    db.event.findMany({ where: { attendances: { some: { userId: person.id } }, AND: { attendances: { some: { userId: viewer.id } } } }, orderBy: { startsAt: "desc" }, take: 6, select: { id: true, slug: true, title: true, startsAt: true, endsAt: true } }),
    isSelf ? null : db.connection.findUnique({ where: { ownerId_targetId: { ownerId: viewer.id, targetId: person.id } } }),
    eventSlug ? db.event.findUnique({ where: { slug: eventSlug }, select: { id: true, slug: true, title: true, startsAt: true, endsAt: true } }) : null,
  ]);
  const activeEvent = contextEvent && sharedEvents.some((e) => e.id === contextEvent.id) ? contextEvent : sharedEvents[0] ?? null;
  const [myAtt, theirAtt] = activeEvent ? await Promise.all([
    db.attendance.findUnique({ where: { userId_eventId: { userId: viewer.id, eventId: activeEvent.id } } }),
    db.attendance.findUnique({ where: { userId_eventId: { userId: person.id, eventId: activeEvent.id } } }),
  ]) : [null, null];
  const meProfile = toMatchProfile(viewer, myAtt), themProfile = toMatchProfile(person, theirAtt);
  const match = !isSelf ? rankMatches(meProfile, [themProfile])[0] : null;
  const [stats, metMap] = await Promise.all([getUserStats(person.id), !isSelf && activeEvent ? meetingStates(viewer.id, activeEvent.id) : null]);
  const badges = earnedBadges(stats);
  const earned = badges.filter((b) => b.earned);
  const strength = profileStrength(person);
  const giver = giverScore(stats);
  const level = levelOf(stats);
  // What they offer that answers what I seek, and what they seek that I can offer.
  const highlightOffer = isSelf ? [] : [...new Set(meProfile.seeking.flatMap((x) => SO_ANSWERS[x.c] ?? [x.c]))];
  const highlightSeek = isSelf ? [] : Object.entries(SO_ANSWERS).filter(([, offers]) => meProfile.offering.some((o) => offers.includes(o.c))).map(([k]) => k);
  const publicAnswers = activeEvent && theirAtt ? (await db.event.findUnique({ where: { id: activeEvent.id }, select: { questions: true } }).then((e) => parseJoinQuestions(e?.questions).filter((q) => q.public)))
    .map((q) => ({ label: q.label, answer: answerText(parseAnswers(theirAtt.answers)[q.id]) })).filter((x) => x.answer) : [];
  const usingEventSO = Boolean(theirAtt?.seeking || theirAtt?.offering);

  const interests = parseList(person.interests), skills = parseList(person.skills), roles = parseList(person.roles), lookingFor = parseList(person.lookingFor);
  const canSeeContact = isSelf || Boolean(connection);

  return (
    <Shell>
      <div className="mx-auto max-w-3xl">
        <Card className="overflow-hidden">
          <div className="h-28 bg-gradient-to-br from-accent-tint via-sunken to-blue-tint" />
          <div className="px-4 pb-5 sm:px-6 sm:pb-6">
            <div className="-mt-12 flex flex-wrap items-end justify-between gap-3">
              <Avatar name={person.name} src={person.image} size={80} ring className="sm:h-[104px] sm:w-[104px]" />
              <div className="flex flex-wrap gap-2">
                {isSelf ? (
                  <Button href="/me" variant="secondary" size="sm"><Pencil size={14} /> Edit profile</Button>
                ) : (
                  <>
                    <Button href={`/messages/${person.id}${activeEvent ? `?event=${activeEvent.slug}` : ""}`} size="sm"><MessageCircle size={15} /> Message</Button>
                    {activeEvent && <MeetupButton toId={person.id} toName={person.name} eventId={activeEvent.id} eventStart={activeEvent.startsAt.toISOString()} eventEnd={activeEvent.endsAt.toISOString()} />}
                    <ConnectionControls targetId={person.id} eventId={activeEvent?.id} saved={Boolean(connection)} note={connection?.note ?? ""} />
                  </>
                )}
              </div>
            </div>
            <div className="mt-4">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-[28px] font-extrabold tracking-[-0.04em] sm:text-[36px]">{person.name}</h1>
                <StatusBadge status={person.status} />
                <LevelChip level={level} />
              </div>
              {person.headline && <p className="mt-1 text-[17px] text-fg/90">{person.headline}</p>}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[14px] text-secondary">
                {(person.title || person.company) && <span className="inline-flex items-center gap-1.5"><Building2 size={14} /> {[person.title, person.company].filter(Boolean).join(" at ")}</span>}
                {person.city && <span className="inline-flex items-center gap-1.5"><MapPin size={14} /> {person.city}</span>}
                {person.industry && <span>{person.industry}</span>}
              </div>
              <div className="mt-3 flex flex-wrap gap-3 text-[14px]">
                {person.linkedin && <a href={person.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline"><Link2 size={14} /> LinkedIn</a>}
                {person.website && <a href={person.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline"><Globe size={14} /> Website</a>}
                {person.twitter && <span className="inline-flex items-center gap-1 text-secondary"><AtSign size={14} /> {person.twitter.replace(/^@/, "")}</span>}
                {canSeeContact && person.phone && <span className="inline-flex items-center gap-1 text-secondary"><Phone size={14} /> {person.phone}</span>}
              </div>
              {!isSelf && activeEvent && (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-sunken p-3">
                  <MetButton otherId={person.id} otherName={person.name} eventId={activeEvent.id} initial={metMap?.get(person.id) ?? NO_MEETING} />
                  <span className="text-[12px] text-tertiary">Met at {activeEvent.title}? They confirm with one tap — it counts toward both your goals.</span>
                </div>
              )}
            </div>
          </div>
        </Card>

        <div className="mt-6 grid gap-6 md:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            {match && match.reasons.length > 0 && (
              <Card className="border-accent/20 bg-accent-tint p-5">
                <div className="flex items-center justify-between"><h2 className="text-[16px] font-semibold text-accent">Why you two should talk</h2><span className="text-[20px] font-semibold text-accent">{match.score}%</span></div>
                <ul className="mt-2 space-y-1 text-[14px] text-fg/90">{match.reasons.map((r) => <li key={r}>· {r}</li>)}</ul>
                {activeEvent && <p className="mt-3 text-[12px] text-secondary">Based on your profiles at {activeEvent.title}</p>}
              </Card>
            )}
            {(themProfile.seeking.length > 0 || themProfile.offering.length > 0) && (
              <section>
                <div className="mb-2 flex items-baseline justify-between"><h2 className="font-display text-[22px] font-extrabold tracking-[-0.03em]">Seeking &amp; offering</h2>{usingEventSO && activeEvent && <span className="text-[12px] text-tertiary">At {activeEvent.title}</span>}</div>
                <SeekOfferView seeking={themProfile.seeking} offering={themProfile.offering} highlightOffer={highlightOffer} highlightSeek={highlightSeek} />
              </section>
            )}
            {isSelf && !themProfile.seeking.length && !themProfile.offering.length && (
              <Card className="border-dashed p-5 text-[14px] text-secondary">Add what you&apos;re seeking and offering — it&apos;s how people find you. <Link href="/me" className="font-semibold text-accent">Add it</Link></Card>
            )}
            {(theirAtt?.intent || publicAnswers.length > 0) && activeEvent && (
              <Card className="p-5">
                <h2 className="text-[13px] font-semibold uppercase tracking-wide text-tertiary">At {activeEvent.title}</h2>
                {theirAtt?.intent && <p className="mt-2 text-[16px]">&ldquo;{theirAtt.intent}&rdquo;</p>}
                {publicAnswers.length > 0 && <dl className="mt-3 space-y-2">{publicAnswers.map((a) => <div key={a.label}><dt className="text-[12px] text-tertiary">{a.label}</dt><dd className="text-[14px] font-medium">{a.answer}</dd></div>)}</dl>}
              </Card>
            )}
            {person.bio && <Card className="p-5"><h2 className="text-[13px] font-semibold uppercase tracking-wide text-tertiary">About</h2><p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{person.bio}</p></Card>}
            {lookingFor.length > 0 && <Card className="p-5"><h2 className="text-[13px] font-semibold uppercase tracking-wide text-tertiary">Looking to meet</h2><div className="mt-2 flex flex-wrap gap-1.5">{lookingFor.map((l) => <Badge key={l} tone="accent" size="md">{lookingForLabel(l)}</Badge>)}</div></Card>}
            {(roles.length > 0 || skills.length > 0) && (
              <Card className="p-5">
                <h2 className="text-[13px] font-semibold uppercase tracking-wide text-tertiary">Does</h2>
                <div className="mt-2 flex flex-wrap gap-1.5">{roles.map((r) => <Badge key={r} size="md" tone="blue">{r}</Badge>)}{skills.map((s) => <Badge key={s} size="md">{s}</Badge>)}</div>
              </Card>
            )}
            {interests.length > 0 && <Card className="p-5"><h2 className="text-[13px] font-semibold uppercase tracking-wide text-tertiary">Interests</h2><div className="mt-2 flex flex-wrap gap-1.5">{interests.map((i) => <Badge key={i} size="md" tone={parseList(viewer.interests).includes(i) && !isSelf ? "accent" : "neutral"}>{i}</Badge>)}</div>{!isSelf && interests.some((i) => parseList(viewer.interests).includes(i)) && <p className="mt-2 text-[12px] text-tertiary">Highlighted = shared with you</p>}</Card>}
          </div>
          <div className="space-y-6">
            <Card className="overflow-hidden">
              <div className="border-b border-separator"><LevelCard level={level} streak={stats.streak} self={isSelf} /></div>
              <div className="grid grid-cols-3 divide-x divide-separator border-b border-separator text-center">
                {[["Giver score", giver], ["Met", stats.meetings], ["Kudos", stats.kudosReceived]].map(([l, v]) => (
                  <div key={l as string} className="px-2 py-4"><div className="numeral text-[26px] leading-none">{v}</div><div className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-tertiary">{l}</div></div>
                ))}
              </div>
              <div className="p-5">
                <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-tertiary">Badges · {earned.length}/{badges.length}</h2>
                {isSelf ? <BadgeShelf badges={badges} /> : earned.length ? <BadgeShelf badges={badges} showLocked={false} /> : <p className="text-[13px] text-secondary">No badges yet.</p>}
                {isSelf && <div className="mt-5 border-t border-separator pt-4"><StrengthMeter {...strength} /></div>}
              </div>
            </Card>
            <Card className="p-5">
              <h2 className="flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-wide text-tertiary"><CalendarDays size={13} /> {isSelf ? "Your events" : "Events in common"}</h2>
              <ul className="mt-2 space-y-2">
                {sharedEvents.map((e) => <li key={e.id}><Link href={`/e/${e.slug}`} className="block rounded-xl p-2 -mx-2 hover:bg-sunken"><div className="text-[14px] font-medium">{e.title}</div><div className="text-[12px] text-secondary">{formatShortDate(e.startsAt)}</div></Link></li>)}
                {sharedEvents.length === 0 && <li className="text-[14px] text-secondary">None yet</li>}
              </ul>
            </Card>
            {!isSelf && <div className="rounded-2xl bg-sunken p-4 text-[13px] text-secondary"><Handshake size={16} className="mb-1 text-accent" /> Pick a time and a spot at the venue.</div>}
          </div>
        </div>
      </div>
    </Shell>
  );
}
