import "server-only";
import { cache } from "react";
import { db } from "./db";
import { getAttendees } from "./events";
import { pairScorer, toMatchProfile, type MatchResult } from "./matching";
import { meetingStates, NO_MEETING, type MetState } from "./meetings";
import { circleFit, circleName, formGroups } from "./circle-groups";

type Attendee = Awaited<ReturnType<typeof getAttendees>>[number];
type EventLike = { id: string; organizerId: string; circleSize: number; circlesEnabled: boolean; circleRound: number; circleRoundEndsAt?: Date | null };

/** How much less we want two people together again in a later round, or once they've already met. */
const SAT_TOGETHER_PENALTY = 100;
const ALREADY_MET_PENALTY = 15;
const pairKey = (a: string, b: string) => (a < b ? `${a}:${b}` : `${b}:${a}`);

/** Guests in the room (the host isn't placed in a circle) and a scorer for any pair. */
async function room(event: { id: string; organizerId: string }) {
  const attendees = (await getAttendees(event.id)).filter((a) => a.userId !== event.organizerId);
  const scorer = pairScorer(attendees.map((a) => toMatchProfile(a.user, a)));
  return { attendees, scorer, byId: new Map(attendees.map((a) => [a.userId, a])) };
}

/** Pairs who shared a circle in an earlier round, as sorted "a:b" keys. */
async function satTogether(eventId: string) {
  const rows = await db.circleRecord.findMany({ where: { eventId }, select: { circleId: true, userId: true } });
  const byCircle = new Map<string, string[]>();
  for (const r of rows) byCircle.set(r.circleId, [...(byCircle.get(r.circleId) ?? []), r.userId]);
  const pairs = new Set<string>();
  for (const ids of byCircle.values()) for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.add(pairKey(ids[i], ids[j]));
  return pairs;
}

/**
 * (Re)makes the circles of the current round. Locked guests stay where they are; everyone
 * else is regrouped. Circles keep their names, spots and chats when they're reused, and a
 * new round's circles take the names and places of the same tables in the round before.
 * From round 2 on, people who already sat together or already met are kept apart where possible.
 */
export async function makeCircles(event: EventLike) {
  const round = event.circleRound;
  const { attendees, scorer, byId } = await room(event);
  const [existing, earlier] = await Promise.all([
    db.circle.findMany({ where: { eventId: event.id, round }, orderBy: { position: "asc" }, include: { members: true } }),
    round > 1 ? db.circle.findMany({ where: { eventId: event.id, round: { lt: round } }, orderBy: { round: "asc" } }) : [],
  ]);
  const template = new Map(earlier.map((c) => [c.position, c]));
  const present = new Set(attendees.map((a) => a.userId));
  const [together, met] = await Promise.all([satTogether(event.id), metPairs(event.id, [...present])]);
  const locked = new Map<string, number>();
  existing.forEach((c, i) => c.members.forEach((m) => { if (m.locked && present.has(m.userId)) locked.set(m.userId, i); }));

  const groups = formGroups({
    ids: [...present],
    affinity: (a, b) => scorer.mutual(a, b)
      - (together.has(pairKey(a, b)) ? SAT_TOGETHER_PENALTY : 0)
      - (met.has(`${a}:${b}`) ? ALREADY_MET_PENALTY : 0),
    company: (id) => byId.get(id)?.user.company,
    size: event.circleSize,
    locked,
  });

  await db.$transaction(async (tx) => {
    await tx.circleMember.deleteMany({ where: { eventId: event.id, OR: [{ locked: false }, { userId: { notIn: [...present] } }] } });
    for (let c = 0; c < groups.length; c++) {
      const t = template.get(c + 1);
      const circle = existing[c] ?? await tx.circle.create({ data: { eventId: event.id, round, name: t?.name ?? circleName(c + 1), spot: t ? t.spot : `Table ${c + 1}`, position: c + 1 } });
      const stay = new Set(existing[c]?.members.filter((m) => m.locked && present.has(m.userId)).map((m) => m.userId) ?? []);
      const add = groups[c].filter((id) => !stay.has(id));
      if (add.length) await tx.circleMember.createMany({ data: add.map((userId) => ({ circleId: circle.id, eventId: event.id, userId })) });
    }
    const extra = existing.slice(groups.length).map((c) => c.id);
    if (extra.length) await tx.circle.deleteMany({ where: { id: { in: extra } } });
  });
  return groups.length;
}

/**
 * Ends the current round and starts the next one: records who sat where, clears the locks,
 * regroups everyone with new people and (optionally) starts a timer for the new round.
 */
export async function startNextRound(event: EventLike, minutes: number | null) {
  const round = event.circleRound;
  const seats = await db.circleMember.findMany({ where: { eventId: event.id, circle: { round } }, select: { circleId: true, userId: true } });
  const circleIds = [...new Set(seats.map((s) => s.circleId))];
  const next = round + 1;
  const endsAt = minutes ? new Date(Date.now() + minutes * 60e3) : null;
  await db.$transaction([
    db.circleRecord.deleteMany({ where: { circleId: { in: circleIds } } }),
    db.circleRecord.createMany({ data: seats.map((s) => ({ eventId: event.id, circleId: s.circleId, userId: s.userId, round })) }),
    db.circleMember.updateMany({ where: { eventId: event.id }, data: { locked: false } }),
    db.event.update({ where: { id: event.id }, data: { circleRound: next, circleRoundEndsAt: endsAt } }),
  ]);
  const made = await makeCircles({ ...event, circleRound: next });
  return { round: next, made };
}

/**
 * Seats a guest who joined after the circles were made: the best-fitting circle among
 * the emptiest ones that still have room. When every circle is full, it opens a new one.
 */
export async function placeGuest(event: EventLike, userId: string) {
  const circles = await db.circle.findMany({ where: { eventId: event.id, round: event.circleRound }, orderBy: { position: "asc" }, include: { members: { select: { userId: true } } } });
  const { scorer, byId } = await room(event);
  if (!byId.has(userId)) return null;
  const open = circles.filter((c) => c.members.length < event.circleSize);
  let pick: { id: string } | undefined;
  if (open.length) {
    const smallest = Math.min(...open.map((c) => c.members.length));
    pick = open
      .filter((c) => c.members.length <= smallest + 1)
      .map((c) => {
        const ids = c.members.map((m) => m.userId).filter((id) => byId.has(id));
        const fit = ids.length ? ids.reduce((s, id) => s + scorer.mutual(userId, id), 0) / ids.length : 0;
        return { c, score: fit - (c.members.length - smallest) * 12 };
      })
      .sort((x, y) => y.score - x.score || x.c.position - y.c.position)[0].c;
  } else {
    const position = Math.max(0, ...circles.map((c) => c.position)) + 1;
    pick = await db.circle.create({ data: { eventId: event.id, round: event.circleRound, name: circleName(position), spot: `Table ${position}`, position } });
  }
  // Upsert: two renders at once must not seat the same guest twice.
  return db.circleMember.upsert({
    where: { eventId_userId: { eventId: event.id, userId } },
    create: { circleId: pick.id, eventId: event.id, userId },
    update: {},
    include: { circle: true },
  });
}

/** Confirmed meetings between people in `ids` at this event, as "a:b" keys (both orders). */
async function metPairs(eventId: string, ids: string[]) {
  const rows = await db.meeting.findMany({ where: { eventId, status: "CONFIRMED", requesterId: { in: ids }, otherId: { in: ids } }, select: { requesterId: true, otherId: true } });
  return new Set(rows.flatMap((m) => [`${m.requesterId}:${m.otherId}`, `${m.otherId}:${m.requesterId}`]));
}

function countPairs(ids: string[], met: Set<string>) {
  let done = 0, total = 0;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { total++; if (met.has(`${ids[i]}:${ids[j]}`)) done++; }
  return { done, total };
}

export type CircleMate = { attendee: Attendee; match: MatchResult; met: MetState };
export type MyCircle = {
  circle: { id: string; name: string; spot: string | null; position: number };
  round: number;
  /** When the host's timer for this round runs out. */
  endsAt: Date | null;
  /** Circles you sat in during earlier rounds; their chats stay open to you. */
  earlier: Array<{ id: string; name: string; round: number }>;
  mates: CircleMate[];
  /** How many of your circle-mates you've met. */
  metCount: number;
  /** Everyone in the circle has met everyone else. */
  complete: boolean;
  pairs: { done: number; total: number };
  fit: number;
  messages: number;
  last: { body: string; sender: string; at: Date } | null;
};

type ViewerUser = Parameters<typeof toMatchProfile>[0];

/** The viewer's circle at an event, seating them first if they arrived after the circles were made. */
export const getMyCircle = cache(async (user: ViewerUser, event: EventLike): Promise<MyCircle | null> => {
  if (!event.circlesEnabled || user.id === event.organizerId) return null;
  let seat = await db.circleMember.findUnique({ where: { eventId_userId: { eventId: event.id, userId: user.id } }, include: { circle: true } });
  // A seat left over from an earlier round (e.g. a round started while this guest's row was being written).
  if (seat && seat.circle.round !== event.circleRound) {
    await db.circleMember.deleteMany({ where: { id: seat.id } });
    seat = null;
  }
  if (!seat) {
    seat = await placeGuest(event, user.id);
    if (!seat) return null;
  }
  const [members, { scorer, byId }, met, messages, last, records] = await Promise.all([
    db.circleMember.findMany({ where: { circleId: seat.circleId }, orderBy: { createdAt: "asc" }, select: { userId: true } }),
    room(event),
    meetingStates(user.id, event.id),
    db.circleMessage.count({ where: { circleId: seat.circleId } }),
    db.circleMessage.findFirst({ where: { circleId: seat.circleId }, orderBy: { createdAt: "desc" }, include: { sender: { select: { name: true } } } }),
    db.circleRecord.findMany({ where: { eventId: event.id, userId: user.id }, orderBy: { round: "asc" }, include: { circle: { select: { id: true, name: true, round: true } } } }),
  ]);
  const ids = members.map((m) => m.userId).filter((id) => byId.has(id));
  const mates = ids.filter((id) => id !== user.id).map((id) => ({ attendee: byId.get(id)!, match: scorer.result(user.id, id), met: met.get(id) ?? NO_MEETING }))
    .sort((a, b) => b.match.score - a.match.score);
  const pairs = countPairs(ids, await metPairs(event.id, ids));
  return {
    circle: { id: seat.circle.id, name: seat.circle.name, spot: seat.circle.spot, position: seat.circle.position },
    round: event.circleRound,
    endsAt: event.circleRoundEndsAt ?? null,
    earlier: records.map((r) => r.circle),
    mates,
    metCount: mates.filter((m) => m.met.state === "met").length,
    complete: pairs.total > 0 && pairs.done === pairs.total,
    pairs,
    fit: circleFit(ids, scorer.mutual),
    messages,
    last: last ? { body: last.body, sender: last.sender.name, at: last.createdAt } : null,
  };
});

/** Organizer console: every circle with its people, how well they fit and how far they've got. */
export async function getCircleBoard(event: EventLike) {
  const [{ attendees, scorer, byId }, circles] = await Promise.all([
    room(event),
    db.circle.findMany({ where: { eventId: event.id, round: event.circleRound }, orderBy: { position: "asc" }, include: { members: { orderBy: { createdAt: "asc" } }, _count: { select: { messages: true } } } }),
  ]);
  const seated = new Set(circles.flatMap((c) => c.members.map((m) => m.userId)));
  const allIds = [...seated].filter((id) => byId.has(id));
  const met = await metPairs(event.id, allIds);
  const board = circles.map((c) => {
    const members = c.members.filter((m) => byId.has(m.userId));
    const ids = members.map((m) => m.userId);
    let best: { a: string; b: string; score: number } | null = null;
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const s = scorer.mutual(ids[i], ids[j]);
      if (!best || s > best.score) best = { a: ids[i], b: ids[j], score: s };
    }
    return {
      id: c.id, name: c.name, spot: c.spot, position: c.position,
      members: members.map((m) => ({ id: m.id, userId: m.userId, locked: m.locked, attendee: byId.get(m.userId)! })),
      fit: circleFit(ids, scorer.mutual),
      pairs: countPairs(ids, met),
      messages: c._count.messages,
      best: best ? { a: byId.get(best.a)!.user.name, b: byId.get(best.b)!.user.name, score: best.score } : null,
    };
  });
  const unplaced = attendees.filter((a) => !seated.has(a.userId));
  return { circles: board, unplaced, guests: attendees.length };
}

/** Who may read and write a circle's chat: its members (now or in an earlier round) and the host. */
export async function circleAccess(circleId: string, userId: string) {
  const circle = await db.circle.findUnique({ where: { id: circleId }, include: { event: { select: { organizerId: true, slug: true, circlesEnabled: true } } } });
  if (!circle) return null;
  const host = circle.event.organizerId === userId;
  if (!host) {
    if (!circle.event.circlesEnabled) return null;
    const seat = await db.circleMember.findUnique({ where: { eventId_userId: { eventId: circle.eventId, userId } } });
    if (seat?.circleId !== circleId) {
      const record = await db.circleRecord.findUnique({ where: { circleId_userId: { circleId, userId } } });
      if (!record) return null;
    }
  }
  return { circle, host };
}
