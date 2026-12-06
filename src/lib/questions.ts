import "server-only";
import { db } from "./db";

export const SHARP_VOTES = 5;

/** Questions for an event, ranked: on-screen first, then open by votes, then answered. */
export async function getQuestions(eventId: string, kind: "STAGE" | "ROOM", viewerId?: string, includeHidden = false) {
  const rows = await db.eventQuestion.findMany({
    where: { eventId, kind, ...(includeHidden ? {} : { hidden: false }) },
    include: {
      author: { select: { id: true, name: true, image: true, headline: true } },
      agendaItem: { select: { id: true, title: true, speaker: true } },
      _count: { select: { votes: true, helpers: true } },
      votes: viewerId ? { where: { userId: viewerId }, select: { id: true } } : false,
      helpers: { select: { user: { select: { id: true, name: true, image: true } } }, take: 5, orderBy: { createdAt: "asc" } },
    },
  });
  return rows
    .map((q) => ({
      id: q.id, body: q.body, kind: q.kind, createdAt: q.createdAt, answeredAt: q.answeredAt, pinned: q.pinned, hidden: q.hidden,
      anonymous: q.anonymous, author: q.author, agendaItem: q.agendaItem,
      votes: q._count.votes, helperCount: q._count.helpers, helpers: q.helpers.map((h) => h.user),
      voted: Array.isArray(q.votes) && q.votes.length > 0, mine: q.authorId === viewerId,
      sharp: q._count.votes >= SHARP_VOTES,
    }))
    .sort((a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      Number(Boolean(a.answeredAt)) - Number(Boolean(b.answeredAt)) ||
      b.votes - a.votes ||
      b.createdAt.getTime() - a.createdAt.getTime());
}

export type BoardQuestion = Awaited<ReturnType<typeof getQuestions>>[number];

export function serializeQuestions(qs: BoardQuestion[], relative: (d: Date) => string) {
  return qs.map((q) => ({
    id: q.id, body: q.body, kind: q.kind, createdAt: q.createdAt.toISOString(), answered: Boolean(q.answeredAt), pinned: q.pinned, hidden: q.hidden,
    anonymous: q.anonymous, author: q.author, agendaItem: q.agendaItem ? { title: q.agendaItem.title, speaker: q.agendaItem.speaker } : null,
    votes: q.votes, voted: q.voted, mine: q.mine, sharp: q.sharp, helperCount: q.helperCount, helpers: q.helpers, ago: relative(q.createdAt),
  }));
}
