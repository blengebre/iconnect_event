import "server-only";
import { cache } from "react";
import { db } from "./db";
import { getAttendees } from "./events";
import { exchanges, toMatchProfile } from "./matching";
import { activeChallenges, FULL_CIRCLE_BONUS, POINTS_PER_MEETING, type ChallengeId } from "./challenge-defs";

type EventLike = { id: string; organizerId: string; circleRound: number; challengesOff: string };

export type Player = {
  userId: string; name: string; image: string | null; headline: string;
  score: number; rank: number; meetings: number; done: ChallengeId[]; circleId: string | null;
};
export type CircleStanding = {
  id: string; name: string; spot: string | null; position: number;
  score: number; rank: number; complete: boolean; pairs: { done: number; total: number };
  members: Player[];
};

/** Competition ranking: equal scores share a rank (1, 2, 2, 4). */
function rankBy<T extends { score: number; rank: number }>(rows: T[]) {
  rows.forEach((r, i) => { r.rank = i > 0 && rows[i - 1].score === r.score ? rows[i - 1].rank : i + 1; });
  return rows;
}

/**
 * Points, challenges and circle standings for an event: everything the guest card,
 * the host console and the projector screen show. Worked out from what people already
 * did in the app, so there's nothing to tick off by hand.
 */
export const getStandings = cache(async (event: EventLike) => {
  const challenges = activeChallenges(event.challengesOff);
  const on = new Set(challenges.map((c) => c.id));
  const everyone = await getAttendees(event.id);
  const guests = everyone.filter((a) => a.userId !== event.organizerId);
  const profiles = new Map(everyone.map((a) => [a.userId, toMatchProfile(a.user, a)]));
  const names = new Map(everyone.map((a) => [a.userId, a.user.name]));

  const [meetings, seats, records, posters, helpers, givers, circles] = await Promise.all([
    db.meeting.findMany({ where: { eventId: event.id, status: "CONFIRMED" }, select: { requesterId: true, otherId: true, confirmedAt: true, createdAt: true }, orderBy: { confirmedAt: "desc" } }),
    db.circleMember.findMany({ where: { eventId: event.id, circle: { round: event.circleRound } }, select: { userId: true, circleId: true } }),
    db.circleRecord.findMany({ where: { eventId: event.id }, select: { userId: true, circleId: true } }),
    db.circleMessage.findMany({ where: { circle: { eventId: event.id } }, select: { senderId: true }, distinct: ["senderId"] }),
    db.questionHelper.findMany({ where: { question: { eventId: event.id } }, select: { userId: true }, distinct: ["userId"] }),
    db.kudos.findMany({ where: { meeting: { eventId: event.id } }, select: { fromId: true }, distinct: ["fromId"] }),
    db.circle.findMany({ where: { eventId: event.id, round: event.circleRound }, orderBy: { position: "asc" }, select: { id: true, name: true, spot: true, position: true } }),
  ]);

  const metBy = new Map<string, Set<string>>();
  for (const m of meetings) {
    metBy.set(m.requesterId, (metBy.get(m.requesterId) ?? new Set()).add(m.otherId));
    metBy.set(m.otherId, (metBy.get(m.otherId) ?? new Set()).add(m.requesterId));
  }
  const met = (a: string, b: string) => metBy.get(a)?.has(b) ?? false;

  // Every circle anyone sat in at this event (this round and earlier ones).
  const groups = new Map<string, Set<string>>();
  for (const r of [...records, ...seats]) groups.set(r.circleId, (groups.get(r.circleId) ?? new Set()).add(r.userId));
  const groupsOf = new Map<string, string[][]>();
  for (const ids of groups.values()) for (const id of ids) groupsOf.set(id, [...(groupsOf.get(id) ?? []), [...ids]]);
  const seatOf = new Map(seats.map((s) => [s.userId, s.circleId]));

  const posted = new Set(posters.map((p) => p.senderId));
  const helped = new Set(helpers.map((h) => h.userId));
  const thanked = new Set(givers.map((g) => g.fromId));

  const players: Player[] = guests.map((a) => {
    const id = a.userId;
    const mine = groupsOf.get(id) ?? [];
    const mates = new Set(mine.flat());
    const people = [...(metBy.get(id) ?? [])];
    const me = profiles.get(id)!;
    const checks: Record<ChallengeId, boolean> = {
      checkin: Boolean(a.checkedInAt),
      hello: posted.has(id),
      circle_all: mine.some((g) => { const others = g.filter((x) => x !== id); return others.length > 0 && others.every((x) => met(id, x)); }),
      outside: people.some((x) => !mates.has(x)),
      exchange: people.some((x) => { const p = profiles.get(x); return Boolean(p && exchanges(me.seeking, p.offering).length); }),
      helper: helped.has(id),
      kudos: thanked.has(id),
    };
    const done = challenges.filter((c) => checks[c.id]).map((c) => c.id);
    const score = people.length * POINTS_PER_MEETING + challenges.filter((c) => checks[c.id]).reduce((s, c) => s + c.points, 0);
    return {
      userId: id, name: a.user.name, image: a.user.image ?? null,
      headline: a.user.headline || [a.user.title, a.user.company].filter(Boolean).join(" · "),
      score, rank: 0, meetings: people.length, done, circleId: seatOf.get(id) ?? null,
    };
  });
  players.sort((x, y) => y.score - x.score || y.meetings - x.meetings || x.name.localeCompare(y.name));
  rankBy(players);
  const byId = new Map(players.map((p) => [p.userId, p]));

  const standings: CircleStanding[] = circles.map((c) => {
    const members = [...(groups.get(c.id) ?? [])].filter((id) => seatOf.get(id) === c.id && byId.has(id)).map((id) => byId.get(id)!);
    let done = 0, total = 0;
    for (let i = 0; i < members.length; i++) for (let j = i + 1; j < members.length; j++) { total++; if (met(members[i].userId, members[j].userId)) done++; }
    const complete = members.length >= 2 && done === total;
    const avg = members.length ? members.reduce((s, m) => s + m.score, 0) / members.length : 0;
    return { ...c, members, pairs: { done, total }, complete, score: Math.round(avg) + (complete ? FULL_CIRCLE_BONUS : 0), rank: 0 };
  }).filter((c) => c.members.length > 0);
  standings.sort((x, y) => y.score - x.score || x.position - y.position);
  rankBy(standings);

  const recent = meetings
    .filter((m) => names.has(m.requesterId) && names.has(m.otherId))
    .slice(0, 8)
    .map((m) => ({ a: names.get(m.requesterId)!, b: names.get(m.otherId)!, at: m.confirmedAt ?? m.createdAt }));

  return {
    challenges,
    players,
    circles: standings,
    recent,
    totals: { meetings: meetings.length, challengesDone: players.reduce((s, p) => s + p.done.length, 0), guests: players.length },
    challengeCounts: Object.fromEntries(challenges.map((c) => [c.id, players.filter((p) => p.done.includes(c.id)).length])) as Record<ChallengeId, number>,
  };
});

export type Standings = Awaited<ReturnType<typeof getStandings>>;

/** One guest's line in the standings: their points and how their circle is doing. */
export function standingFor(s: Standings, userId: string) {
  const player = s.players.find((p) => p.userId === userId);
  if (!player) return null;
  const c = s.circles.find((x) => x.id === player.circleId);
  return { player, players: s.players.length, circle: c ? { name: c.name, rank: c.rank, of: s.circles.length } : null };
}
