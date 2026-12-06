import "server-only";
import { cache } from "react";
import { db } from "./db";
import { getAttendees } from "./events";
import { rankMutual, toMatchProfile, type MatchResult } from "./matching";
import { FIVE } from "./constants";
import { meetingStates, NO_MEETING, type MetState } from "./meetings";

/** Past this many lists, a person's pick score is discounted so one popular guest isn't everyone's pick. */
const POPULAR_AFTER = 4;
const POPULAR_PENALTY = 6;

type Attendee = Awaited<ReturnType<typeof getAttendees>>[number];
type ViewerUser = Parameters<typeof toMatchProfile>[0];
type ViewerAttendance = Parameters<typeof toMatchProfile>[1];

export type FivePick = {
  targetId: string;
  rank: number;
  attendee: Attendee;
  match: MatchResult;
  /** They have the viewer on their own list too. */
  mutual: boolean;
  met: MetState;
};

export type Five = { picks: FivePick[]; metCount: number; canSwap: boolean };

/**
 * The viewer's "5 to meet" at an event. Picks are chosen once and kept stable, so the
 * list doesn't reshuffle while someone is walking the room. Empty slots (a swap, or a
 * pick who left) are refilled with the next best person until the event ends.
 */
export const getFive = cache(async (user: ViewerUser, attendance: ViewerAttendance, event: { id: string; endsAt: Date }): Promise<Five> => {
  const [attendees, existing, met] = await Promise.all([
    getAttendees(event.id),
    db.meetPick.findMany({ where: { eventId: event.id, userId: user.id }, orderBy: { rank: "asc" } }),
    meetingStates(user.id, event.id),
  ]);
  const byId = new Map(attendees.filter((a) => a.userId !== user.id).map((a) => [a.userId, a]));
  const me = toMatchProfile(user, attendance);
  const ranked = rankMutual(me, [...byId.values()].map((a) => toMatchProfile(a.user, a)));
  const matchById = new Map(ranked.map((m) => [m.userId, m]));

  let active = existing.filter((p) => p.status === "ACTIVE" && byId.has(p.targetId)).slice(0, FIVE);
  const ended = event.endsAt < new Date();

  if (active.length < FIVE && !ended) {
    const taken = new Set(existing.map((p) => p.targetId));
    const alreadyMet = new Set([...met].filter(([, m]) => m.state === "met").map(([id]) => id));
    const load = await db.meetPick.groupBy({ by: ["targetId"], where: { eventId: event.id, status: "ACTIVE", userId: { not: user.id } }, _count: { _all: true } });
    const loadById = new Map(load.map((l) => [l.targetId, l._count._all]));
    const fill = ranked
      .filter((m) => !taken.has(m.userId) && !alreadyMet.has(m.userId))
      .map((m) => ({ m, adj: m.score - Math.max(0, (loadById.get(m.userId) ?? 0) - POPULAR_AFTER) * POPULAR_PENALTY }))
      .sort((a, b) => b.adj - a.adj || a.m.userId.localeCompare(b.m.userId))
      .slice(0, FIVE - active.length);
    let rank = Math.max(0, ...existing.map((p) => p.rank));
    for (const { m } of fill) {
      rank += 1;
      // Upsert keeps two concurrent renders from failing on the unique key.
      await db.meetPick.upsert({
        where: { eventId_userId_targetId: { eventId: event.id, userId: user.id, targetId: m.userId } },
        create: { eventId: event.id, userId: user.id, targetId: m.userId, rank },
        update: {},
      });
    }
    if (fill.length) {
      active = (await db.meetPick.findMany({ where: { eventId: event.id, userId: user.id, status: "ACTIVE" }, orderBy: { rank: "asc" } }))
        .filter((p) => byId.has(p.targetId))
        .slice(0, FIVE);
    }
  }

  const mutualRows = active.length
    ? await db.meetPick.findMany({ where: { eventId: event.id, userId: { in: active.map((p) => p.targetId) }, targetId: user.id, status: "ACTIVE" }, select: { userId: true } })
    : [];
  const mutual = new Set(mutualRows.map((r) => r.userId));

  const picks = active.map((p) => ({
    targetId: p.targetId,
    rank: p.rank,
    attendee: byId.get(p.targetId)!,
    match: matchById.get(p.targetId)!,
    mutual: mutual.has(p.targetId),
    met: met.get(p.targetId) ?? NO_MEETING,
  }));
  const pool = ranked.filter((m) => !existing.some((p) => p.targetId === m.userId)).length;
  return { picks, metCount: picks.filter((p) => p.met.state === "met").length, canSwap: !ended && pool > 0 };
});

/** Organizer view: how many picks across the room turned into confirmed meetings. */
export async function fiveStats(eventId: string) {
  const [picks, meetings] = await Promise.all([
    db.meetPick.findMany({ where: { eventId, status: "ACTIVE" }, select: { userId: true, targetId: true } }),
    db.meeting.findMany({ where: { eventId, status: "CONFIRMED" }, select: { requesterId: true, otherId: true } }),
  ]);
  const metPairs = new Set(meetings.flatMap((m) => [`${m.requesterId}:${m.otherId}`, `${m.otherId}:${m.requesterId}`]));
  const guests = new Set(picks.map((p) => p.userId)).size;
  const met = picks.filter((p) => metPairs.has(`${p.userId}:${p.targetId}`)).length;
  return { guests, picks: picks.length, met, pct: picks.length ? Math.round((met / picks.length) * 100) : 0 };
}
