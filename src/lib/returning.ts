import "server-only";
import { db } from "./db";

/**
 * Who's coming back: for each guest at this event, how many earlier events they went to,
 * and how many of those were yours. One query for the whole guest list.
 */
export async function returningGuests(event: { id: string; organizerId: string; startsAt: Date }, guestIds: string[]) {
  const past = guestIds.length ? await db.attendance.findMany({
    where: { userId: { in: guestIds }, eventId: { not: event.id }, event: { startsAt: { lt: event.startsAt } } },
    select: { userId: true, event: { select: { organizerId: true } } },
  }) : [];
  const byUser = new Map<string, { any: number; yours: number }>(guestIds.map((id) => [id, { any: 0, yours: 0 }]));
  for (const p of past) {
    const row = byUser.get(p.userId);
    if (!row || p.event.organizerId === p.userId) continue;
    row.any++;
    if (p.event.organizerId === event.organizerId) row.yours++;
  }
  const rows = [...byUser.values()];
  return {
    byUser,
    total: rows.length,
    /** Their first event on iConnect. */
    newToApp: rows.filter((r) => r.any === 0).length,
    /** Been to events before, but not yours. */
    newToYou: rows.filter((r) => r.any > 0 && r.yours === 0).length,
    /** Came to one of your events before. */
    returning: rows.filter((r) => r.yours === 1).length,
    /** This is at least their third event of yours. */
    regulars: rows.filter((r) => r.yours >= 2).length,
  };
}

export function ordinalEvent(n: number) {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]} event`;
}
