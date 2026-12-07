import "server-only";
import { cache } from "react";
import { db } from "./db";
import { parseList } from "./utils";
import { parseSO } from "./constants";
import { levelFor, monthStreak, xpFor } from "./levels";

export type BadgeDef = { id: string; label: string; hint: string; emoji: string; tone: "accent" | "gold" | "emerald" | "ink" | "blue" | "purple" };

export const BADGES: BadgeDef[] = [
  { id: "first_checkin", label: "First Check-in", hint: "Checked in at your first event", emoji: "🎟️", tone: "accent" },
  { id: "regular", label: "Regular", hint: "Joined 5 events", emoji: "🔁", tone: "ink" },
  { id: "connector", label: "Connector", hint: "10 confirmed meetings", emoji: "🔗", tone: "accent" },
  { id: "matchmaker", label: "Matchmaker", hint: "3 people thanked you for a great intro", emoji: "🤝", tone: "gold" },
  { id: "super_host", label: "Super Host", hint: "Hosted an event with 20+ guests", emoji: "🎤", tone: "purple" },
  { id: "cross_city", label: "Cross-City", hint: "Went to events in 2+ cities", emoji: "🧭", tone: "blue" },
  { id: "sharp_question", label: "Sharp Question", hint: "A question of yours got 5+ upvotes", emoji: "🎯", tone: "gold" },
  { id: "helper", label: "Helper", hint: "Offered help on 3 room questions", emoji: "🛟", tone: "emerald" },
  { id: "goal_getter", label: "Goal Getter", hint: "Reached your goal at an event", emoji: "🏁", tone: "emerald" },
  { id: "generous", label: "Generous", hint: "Gave 10 kudos", emoji: "💛", tone: "gold" },
  { id: "high_five", label: "High Five", hint: "Met everyone on your 5 to meet at an event", emoji: "🖐️", tone: "emerald" },
  { id: "full_circle", label: "Full Circle", hint: "Met everyone in your circle at an event", emoji: "⭕", tone: "purple" },
  { id: "on_a_roll", label: "On a Roll", hint: "Went to events 3 months in a row", emoji: "🔥", tone: "accent" },
];

/** Raw counts that drive badges and the giver score. One round-trip of parallel queries. */
export const getUserStats = cache(async (userId: string) => {
  const [attendances, meetings, kudosReceived, kudosGiven, introKudos, helps, hosted, sharp, picks, seats, pastSeats] = await Promise.all([
    db.attendance.findMany({ where: { userId }, select: { eventId: true, checkedInAt: true, goalTarget: true, outcome: true, event: { select: { city: true, organizerId: true, startsAt: true } } } }),
    db.meeting.findMany({ where: { status: "CONFIRMED", OR: [{ requesterId: userId }, { otherId: userId }] }, select: { eventId: true, requesterId: true, otherId: true } }),
    db.kudos.count({ where: { toId: userId } }),
    db.kudos.count({ where: { fromId: userId } }),
    db.kudos.count({ where: { toId: userId, kind: "intro" } }),
    db.questionHelper.count({ where: { userId } }),
    db.event.findMany({ where: { organizerId: userId }, select: { _count: { select: { attendances: true } } } }),
    db.eventQuestion.findFirst({ where: { authorId: userId, votes: { some: {} } }, orderBy: { votes: { _count: "desc" } }, select: { _count: { select: { votes: true } } } }),
    db.meetPick.findMany({ where: { userId, status: "ACTIVE" }, select: { eventId: true, targetId: true } }),
    db.circleMember.findMany({ where: { userId, event: { circlesEnabled: true } }, select: { eventId: true, circle: { select: { members: { select: { userId: true } } } } } }),
    // Circles from earlier rounds count too.
    db.circleRecord.findMany({ where: { userId, event: { circlesEnabled: true } }, select: { eventId: true, circle: { select: { records: { select: { userId: true } } } } } }),
  ]);
  const guestAttendances = attendances.filter((a) => a.event.organizerId !== userId);
  const meetingsByEvent = meetings.reduce<Record<string, number>>((m, x) => { if (x.eventId) m[x.eventId] = (m[x.eventId] ?? 0) + 1; return m; }, {});
  const goalsReached = guestAttendances.filter((a) => a.outcome === "YES" || (a.goalTarget && (meetingsByEvent[a.eventId] ?? 0) >= a.goalTarget)).length;
  // High five: every active pick at an event became a confirmed meeting (needs 3+ picks).
  const metAt = new Set(meetings.map((m) => `${m.eventId}:${m.requesterId === userId ? m.otherId : m.requesterId}`));
  const picksByEvent = picks.reduce<Record<string, string[]>>((m, p) => ((m[p.eventId] ??= []).push(p.targetId), m), {});
  const highFives = Object.entries(picksByEvent).filter(([e, ids]) => ids.length >= 3 && ids.every((id) => metAt.has(`${e}:${id}`))).length;
  // Full circle: met every other person in your circle at an event (needs 2+ others).
  const groups = [
    ...seats.map((s) => ({ eventId: s.eventId, ids: s.circle.members.map((m) => m.userId) })),
    ...pastSeats.map((s) => ({ eventId: s.eventId, ids: s.circle.records.map((r) => r.userId) })),
  ];
  const fullCircles = groups.filter((s) => {
    const others = s.ids.filter((id) => id !== userId);
    return others.length >= 2 && others.every((id) => metAt.has(`${s.eventId}:${id}`));
  }).length;
  // Attended: joined as a guest and the event has started.
  const now = new Date();
  const attended = guestAttendances.filter((a) => a.event.startsAt <= now);
  return {
    highFives,
    fullCircles,
    eventsAttended: attended.length,
    streak: monthStreak(attended.map((a) => a.event.startsAt), now),
    eventsJoined: guestAttendances.length,
    checkins: attendances.filter((a) => a.checkedInAt).length,
    cities: new Set(attendances.map((a) => a.event.city)).size,
    meetings: meetings.length,
    kudosReceived, kudosGiven, introKudos, helps,
    biggestHosted: Math.max(0, ...hosted.map((h) => h._count.attendances)),
    eventsHosted: hosted.length,
    topQuestionVotes: sharp?._count.votes ?? 0,
    goalsReached,
  };
});

export type UserStats = Awaited<ReturnType<typeof getUserStats>>;

export function earnedBadges(s: UserStats) {
  const has: Record<string, boolean> = {
    first_checkin: s.checkins >= 1,
    regular: s.eventsJoined >= 5,
    connector: s.meetings >= 10,
    matchmaker: s.introKudos >= 3,
    super_host: s.biggestHosted >= 20,
    cross_city: s.cities >= 2,
    sharp_question: s.topQuestionVotes >= 5,
    helper: s.helps >= 3,
    goal_getter: s.goalsReached >= 1,
    generous: s.kudosGiven >= 10,
    high_five: s.highFives >= 1,
    full_circle: s.fullCircles >= 1,
    on_a_roll: s.streak.best >= 3,
  };
  const progress: Record<string, [number, number]> = {
    first_checkin: [Math.min(1, s.checkins), 1], regular: [Math.min(5, s.eventsJoined), 5], connector: [Math.min(10, s.meetings), 10],
    matchmaker: [Math.min(3, s.introKudos), 3], super_host: [Math.min(20, s.biggestHosted), 20], cross_city: [Math.min(2, s.cities), 2],
    sharp_question: [Math.min(5, s.topQuestionVotes), 5], helper: [Math.min(3, s.helps), 3], goal_getter: [Math.min(1, s.goalsReached), 1], generous: [Math.min(10, s.kudosGiven), 10],
    high_five: [Math.min(1, s.highFives), 1],
    full_circle: [Math.min(1, s.fullCircles), 1],
    on_a_roll: [Math.min(3, s.streak.best), 3],
  };
  return BADGES.map((b) => ({ ...b, earned: has[b.id], progress: progress[b.id] }));
}

/** Lifetime XP and the level it puts someone at. */
export function levelOf(s: UserStats) {
  return levelFor(xpFor(s));
}

/** Giver score rewards helping others, not just showing up. */
export function giverScore(s: UserStats) {
  return s.kudosReceived * 10 + s.helps * 5 + s.meetings * 3 + s.kudosGiven * 1;
}

export function profileStrength(u: {
  image?: string | null; headline?: string | null; title?: string | null; company?: string | null; bio?: string | null;
  roles: string; interests: string; seeking?: string; offering?: string; linkedin?: string | null; website?: string | null;
}) {
  const checks = [
    { id: "photo", label: "Add a photo", done: Boolean(u.image), w: 15 },
    { id: "headline", label: "Write a headline", done: Boolean(u.headline), w: 10 },
    { id: "work", label: "Add your title or company", done: Boolean(u.title || u.company), w: 10 },
    { id: "roles", label: "Pick your roles", done: parseList(u.roles).length > 0, w: 10 },
    { id: "interests", label: "Pick 3+ interests", done: parseList(u.interests).length >= 3, w: 10 },
    { id: "seeking", label: "Say what you're seeking", done: parseSO(u.seeking).length > 0, w: 15 },
    { id: "offering", label: "Say what you can offer", done: parseSO(u.offering).length > 0, w: 15 },
    { id: "bio", label: "Write a short bio", done: Boolean(u.bio), w: 10 },
    { id: "link", label: "Link LinkedIn or a website", done: Boolean(u.linkedin || u.website), w: 5 },
  ];
  const score = checks.reduce((n, c) => n + (c.done ? c.w : 0), 0);
  const label = score >= 90 ? "All-star" : score >= 70 ? "Strong" : score >= 40 ? "Getting there" : "Just started";
  return { score, label, missing: checks.filter((c) => !c.done) };
}

/** Confirmed meetings for one user at one event (drives the goal tracker). */
export async function meetingsAtEvent(userId: string, eventId: string) {
  return db.meeting.count({ where: { eventId, status: "CONFIRMED", OR: [{ requesterId: userId }, { otherId: userId }] } });
}
