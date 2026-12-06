import "server-only";
import { db } from "./db";

export type MetState = { meetingId: string | null; state: "none" | "waiting" | "confirm" | "met"; kudos: string | null };

/** The viewer's "we met" state with everyone at one event, keyed by the other person's id. */
export async function meetingStates(viewerId: string, eventId: string) {
  const rows = await db.meeting.findMany({
    where: { eventId, status: { in: ["PENDING", "CONFIRMED"] }, OR: [{ requesterId: viewerId }, { otherId: viewerId }] },
    include: { kudos: { where: { fromId: viewerId }, select: { kind: true } } },
  });
  const map = new Map<string, MetState>();
  for (const m of rows) {
    const other = m.requesterId === viewerId ? m.otherId : m.requesterId;
    const state = m.status === "CONFIRMED" ? "met" : m.requesterId === viewerId ? "waiting" : "confirm";
    map.set(other, { meetingId: m.id, state, kudos: m.kudos[0]?.kind ?? null });
  }
  return map;
}

export const NO_MEETING: MetState = { meetingId: null, state: "none", kudos: null };
