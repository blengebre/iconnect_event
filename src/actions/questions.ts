"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export type AskState = { ok?: boolean; error?: string };

function refresh(slug: string) {
  revalidatePath(`/e/${slug}`, "layout");
  revalidatePath(`/dashboard/${slug}`, "layout");
}

async function eventFor(questionId: string) {
  return db.eventQuestion.findUnique({ where: { id: questionId }, include: { event: { select: { id: true, slug: true, organizerId: true } } } });
}

async function canPost(userId: string, eventId: string, organizerId: string) {
  if (userId === organizerId) return true;
  return Boolean(await db.attendance.findUnique({ where: { userId_eventId: { userId, eventId } }, select: { id: true } }));
}

export async function askQuestion(_prev: AskState, formData: FormData): Promise<AskState> {
  const user = await requireUser();
  const slug = String(formData.get("slug") || "");
  const kind = formData.get("kind") === "ROOM" ? "ROOM" : "STAGE";
  const body = String(formData.get("body") || "").trim().slice(0, 280);
  const agendaItemId = String(formData.get("agendaItemId") || "") || null;
  const anonymous = kind === "STAGE" && formData.get("anonymous") === "on";
  if (body.length < 5) return { error: "Write a little more so people know what you're asking." };
  const event = await db.event.findUnique({ where: { slug }, select: { id: true, organizerId: true } });
  if (!event || !(await canPost(user.id, event.id, event.organizerId))) return { error: "Join the event to ask a question." };
  if (agendaItemId && !(await db.agendaItem.findFirst({ where: { id: agendaItemId, eventId: event.id }, select: { id: true } }))) return { error: "That session isn't part of this event." };
  const recent = await db.eventQuestion.count({ where: { authorId: user.id, eventId: event.id, createdAt: { gte: new Date(Date.now() - 60_000) } } });
  if (recent >= 3) return { error: "Slow down a little — try again in a minute." };
  await db.eventQuestion.create({ data: { eventId: event.id, authorId: user.id, kind, body, agendaItemId: kind === "STAGE" ? agendaItemId : null, anonymous } });
  refresh(slug);
  return { ok: true };
}

export async function toggleVote(questionId: string) {
  const user = await requireUser();
  const q = await eventFor(questionId);
  if (!q || !(await canPost(user.id, q.eventId, q.event.organizerId))) return;
  const existing = await db.questionVote.findUnique({ where: { questionId_userId: { questionId, userId: user.id } } });
  if (existing) await db.questionVote.delete({ where: { id: existing.id } });
  else if (q.authorId !== user.id) await db.questionVote.create({ data: { questionId, userId: user.id } });
  refresh(q.event.slug);
}

/** "I can help" on a room question: records the offer and opens a chat with the asker. */
export async function offerHelp(questionId: string) {
  const user = await requireUser();
  const q = await eventFor(questionId);
  if (!q || q.kind !== "ROOM" || q.authorId === user.id) return;
  if (!(await canPost(user.id, q.eventId, q.event.organizerId))) return;
  const already = await db.questionHelper.findUnique({ where: { questionId_userId: { questionId, userId: user.id } } });
  if (!already) {
    await db.questionHelper.create({ data: { questionId, userId: user.id } });
    await db.message.create({
      data: { senderId: user.id, recipientId: q.authorId, eventId: q.eventId, body: `I can help with your question: “${q.body.slice(0, 160)}” — want to meet up or chat here?` },
    });
  }
  refresh(q.event.slug);
  redirect(`/messages/${q.authorId}?event=${q.event.slug}`);
}

export async function deleteQuestion(questionId: string) {
  const user = await requireUser();
  const q = await eventFor(questionId);
  if (!q || (q.authorId !== user.id && q.event.organizerId !== user.id)) return;
  await db.eventQuestion.delete({ where: { id: questionId } });
  refresh(q.event.slug);
}

/** Organizer moderation: answered / pinned / hidden. */
export async function moderateQuestion(questionId: string, action: "answer" | "unanswer" | "pin" | "unpin" | "hide" | "unhide") {
  const user = await requireUser();
  const q = await eventFor(questionId);
  if (!q || q.event.organizerId !== user.id) return;
  const data =
    action === "answer" ? { answeredAt: new Date(), pinned: false } :
    action === "unanswer" ? { answeredAt: null } :
    action === "pin" ? { pinned: true } :
    action === "unpin" ? { pinned: false } :
    action === "hide" ? { hidden: true, pinned: false } : { hidden: false };
  if (action === "pin") await db.eventQuestion.updateMany({ where: { eventId: q.eventId, kind: "STAGE", pinned: true }, data: { pinned: false } });
  await db.eventQuestion.update({ where: { id: questionId }, data });
  refresh(q.event.slug);
}
