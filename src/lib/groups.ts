import "server-only";
import { cache } from "react";
import { db } from "./db";

/**
 * Groups: every circle you've sat in keeps going after the event, as a small group
 * with its chat. You belong to a circle if you're seated in it now or sat in it in an
 * earlier round. Groups disappear if the host turns circles off for that event.
 */

/** Circle ids the user belongs to (now or in an earlier round), at events with circles on. */
async function myCircleIds(userId: string) {
  const [seats, records] = await Promise.all([
    db.circleMember.findMany({ where: { userId, event: { circlesEnabled: true } }, select: { circleId: true } }),
    db.circleRecord.findMany({ where: { userId, event: { circlesEnabled: true } }, select: { circleId: true } }),
  ]);
  return [...new Set([...seats, ...records].map((x) => x.circleId))];
}

/** Unread group messages across all your groups (for the nav badge). Hidden groups don't count. */
export const groupUnreadCount = cache(async (userId: string) => {
  const ids = await myCircleIds(userId);
  if (!ids.length) return 0;
  const reads = await db.circleRead.findMany({ where: { userId, circleId: { in: ids } } });
  const byCircle = new Map(reads.map((r) => [r.circleId, r]));
  const open = ids.filter((id) => !byCircle.get(id)?.hidden);
  if (!open.length) return 0;
  return db.circleMessage.count({
    where: {
      senderId: { not: userId },
      OR: open.map((circleId) => ({ circleId, createdAt: { gt: byCircle.get(circleId)?.lastReadAt ?? new Date(0) } })),
    },
  });
});

export type GroupSummary = Awaited<ReturnType<typeof getGroups>>[number];

/** Your groups, most recently active first, with members, the last message and unread counts. */
export const getGroups = cache(async (userId: string) => {
  const ids = await myCircleIds(userId);
  if (!ids.length) return [];
  const [circles, reads] = await Promise.all([
    db.circle.findMany({
      where: { id: { in: ids } },
      include: {
        event: { select: { slug: true, title: true, startsAt: true, endsAt: true, coverImage: true, circleRound: true } },
        members: { select: { userId: true, user: { select: { id: true, name: true, image: true } } } },
        records: { select: { userId: true, user: { select: { id: true, name: true, image: true } } } },
        messages: { orderBy: { createdAt: "desc" }, take: 1, include: { sender: { select: { name: true } } } },
        _count: { select: { messages: true } },
      },
    }),
    db.circleRead.findMany({ where: { userId, circleId: { in: ids } } }),
  ]);
  const readOf = new Map(reads.map((r) => [r.circleId, r]));
  const unread = await Promise.all(circles.map((c) => {
    const since = readOf.get(c.id)?.lastReadAt ?? new Date(0);
    return db.circleMessage.count({ where: { circleId: c.id, senderId: { not: userId }, createdAt: { gt: since } } });
  }));
  return circles.map((c, i) => {
    const people = new Map([...c.members, ...c.records].map((m) => [m.userId, m.user]));
    const last = c.messages[0] ?? null;
    return {
      id: c.id, name: c.name, round: c.round,
      event: c.event,
      /** Still the circle you're seated in at a live or upcoming event. */
      current: c.members.some((m) => m.userId === userId) && c.round === c.event.circleRound && c.event.endsAt > new Date(),
      people: [...people.values()],
      messages: c._count.messages,
      last: last ? { body: last.body, sender: last.sender.name, at: last.createdAt, mine: last.senderId === userId } : null,
      unread: unread[i],
      hidden: readOf.get(c.id)?.hidden ?? false,
      activity: (last?.createdAt ?? c.createdAt).getTime(),
    };
  }).sort((a, b) => b.activity - a.activity);
});

/** Everyone who belongs to a circle (seated now or in an earlier round). */
export async function groupPeople(circleId: string) {
  const [members, records] = await Promise.all([
    db.circleMember.findMany({ where: { circleId }, select: { userId: true } }),
    db.circleRecord.findMany({ where: { circleId }, select: { userId: true } }),
  ]);
  const ids = [...new Set([...members, ...records].map((m) => m.userId))];
  return db.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, image: true, headline: true, title: true, company: true, status: true } });
}

/** You've read this group up to now. */
export async function markGroupRead(circleId: string, userId: string) {
  await db.circleRead.upsert({
    where: { circleId_userId: { circleId, userId } },
    create: { circleId, userId, lastReadAt: new Date() },
    update: { lastReadAt: new Date() },
  });
}

/** The latest 200 messages of a circle's chat, oldest first. */
export async function loadCircleMessages(circleId: string) {
  const rows = await db.circleMessage.findMany({ where: { circleId }, orderBy: { createdAt: "desc" }, take: 200, include: { sender: { select: { id: true, name: true, image: true } } } });
  return rows.reverse();
}
