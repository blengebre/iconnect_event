import "server-only";
import { db } from "./db";

/** Post-event prompts start the morning after the event ends (08:00 East Africa Time). */
export function outcomePromptAt(endsAt: Date) {
  const EAT = 3 * 3600e3;
  const local = new Date(endsAt.getTime() + EAT);
  const nextMorning = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1, 8, 0, 0);
  return new Date(nextMorning - EAT);
}

/** Everything the viewer should act on: confirm meetings, follow up meetups, rate past events. */
export async function getPrompts(userId: string) {
  const now = new Date();
  const [confirmations, thank, meetups, outcomes] = await Promise.all([
    db.meeting.findMany({
      where: { otherId: userId, status: "PENDING" },
      include: { requester: { select: { id: true, name: true, image: true, headline: true } }, event: { select: { title: true, slug: true } } },
      orderBy: { createdAt: "desc" }, take: 5,
    }),
    // Recently confirmed meetings you haven't thanked yet: a nudge to give kudos.
    db.meeting.findMany({
      where: { status: "CONFIRMED", confirmedAt: { gte: new Date(now.getTime() - 2 * 864e5) }, OR: [{ requesterId: userId }, { otherId: userId }], kudos: { none: { fromId: userId } } },
      include: { requester: { select: { id: true, name: true, image: true } }, other: { select: { id: true, name: true, image: true } }, event: { select: { title: true } } },
      orderBy: { confirmedAt: "desc" }, take: 4,
    }),
    db.meetupRequest.findMany({
      where: {
        status: "ACCEPTED", proposedAt: { lt: new Date(now.getTime() - 15 * 60e3), gte: new Date(now.getTime() - 14 * 864e5) },
        OR: [{ fromId: userId, fromMet: null }, { toId: userId, toMet: null }],
      },
      include: { from: { select: { id: true, name: true, image: true } }, to: { select: { id: true, name: true, image: true } }, event: { select: { title: true } } },
      orderBy: { proposedAt: "desc" }, take: 5,
    }),
    db.attendance.findMany({
      where: { userId, outcome: null, event: { endsAt: { lt: now, gte: new Date(now.getTime() - 14 * 864e5) }, organizerId: { not: userId } } },
      include: { event: { select: { id: true, title: true, slug: true, endsAt: true } } },
      orderBy: { joinedAt: "desc" }, take: 3,
    }),
  ]);
  return {
    confirmations,
    thank: thank.map((m) => ({ ...m, person: m.requesterId === userId ? m.other : m.requester })),
    meetups: meetups.map((m) => ({ ...m, other: m.fromId === userId ? m.to : m.from })),
    outcomes: outcomes.filter((a) => outcomePromptAt(a.event.endsAt) <= now),
  };
}
