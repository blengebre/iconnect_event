"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { KUDOS, OUTCOMES } from "@/lib/constants";
import { notify } from "@/lib/notifications";

type Result = { ok?: boolean; error?: string; status?: "PENDING" | "CONFIRMED" };

function refresh(slug?: string | null) {
  revalidatePath("/home");
  revalidatePath("/meetups");
  revalidatePath("/u/[id]", "page");
  if (slug) revalidatePath(`/e/${slug}`, "layout");
}

async function bothAttend(eventId: string, a: string, b: string) {
  return (await db.attendance.count({ where: { eventId, userId: { in: [a, b] } } })) === 2;
}

/**
 * "I met them". Creates a pending meeting the other person confirms with one tap —
 * or, if they already said they met you, confirms it immediately.
 */
async function recordMet(userId: string, otherId: string, eventId: string, via: "tap" | "scan" | "meetup", confirmNow = false): Promise<Result> {
  if (userId === otherId) return { error: "That's you!" };
  if (!(await bothAttend(eventId, userId, otherId))) return { error: "You both need to be at this event." };
  const existing = await db.meeting.findFirst({
    where: { eventId, OR: [{ requesterId: userId, otherId }, { requesterId: otherId, otherId: userId }] },
  });
  if (existing) {
    if (existing.status === "CONFIRMED") return { ok: true, status: "CONFIRMED" };
    // They asked first (or this is a physical scan): confirm now.
    if (existing.requesterId === otherId || confirmNow) {
      await db.meeting.update({ where: { id: existing.id }, data: { status: "CONFIRMED", confirmedAt: new Date() } });
      return { ok: true, status: "CONFIRMED" };
    }
    if (existing.status === "DECLINED") await db.meeting.update({ where: { id: existing.id }, data: { status: "PENDING", createdAt: new Date() } });
    return { ok: true, status: "PENDING" };
  }
  const newMeeting = await db.meeting.create({
    data: { eventId, requesterId: userId, otherId, via, status: confirmNow ? "CONFIRMED" : "PENDING", confirmedAt: confirmNow ? new Date() : null },
  });
  const requesterUser = await db.user.findUnique({ where: { id: userId }, select: { name: true, image: true } });
  const ev = await db.event.findUnique({ where: { id: eventId }, select: { slug: true, title: true } });
  if (confirmNow) {
    notify(otherId, "meeting_confirmed", { title: "Meeting confirmed!", body: `You and ${requesterUser?.name ?? "someone"} confirmed you met at ${ev?.title ?? "an event"}.`, href: `/e/${ev?.slug}`, imageUrl: requesterUser?.image });
  } else {
    notify(otherId, "meeting_request", { title: `${requesterUser?.name ?? "Someone"} says you met`, body: `Confirm to count it toward your goals at ${ev?.title ?? "an event"}.`, href: "/home", imageUrl: requesterUser?.image });
  }
  return { ok: true, status: confirmNow ? "CONFIRMED" : "PENDING" };
}

export async function markMet(otherId: string, eventId: string): Promise<Result> {
  const user = await requireUser();
  const r = await recordMet(user.id, otherId, eventId, "tap");
  const ev = await db.event.findUnique({ where: { id: eventId }, select: { slug: true } });
  refresh(ev?.slug);
  return r;
}

/** Scanning someone's pass QR is proof you're standing together: confirmed instantly. */
export async function metByPass(passCode: string): Promise<Result> {
  const user = await requireUser();
  const att = await db.attendance.findUnique({ where: { passCode }, include: { event: { select: { slug: true } } } });
  if (!att) return { error: "Pass not found." };
  const r = await recordMet(user.id, att.userId, att.eventId, "scan", true);
  refresh(att.event.slug);
  return r;
}

export async function respondMeeting(id: string, confirm: boolean): Promise<Result> {
  const user = await requireUser();
  const m = await db.meeting.findUnique({ where: { id }, include: { event: { select: { slug: true, title: true } }, requester: { select: { name: true } } } });
  if (!m || m.otherId !== user.id || m.status !== "PENDING") return { error: "Nothing to confirm." };
  await db.meeting.update({ where: { id }, data: confirm ? { status: "CONFIRMED", confirmedAt: new Date() } : { status: "DECLINED" } });
  if (confirm) {
    notify(m.requesterId, "meeting_confirmed", { title: "Meeting confirmed!", body: `${user.name} confirmed you met at ${m.event?.title ?? "an event"}.`, href: m.event ? `/e/${m.event.slug}` : "/home", imageUrl: user.image });
  }
  refresh(m.event?.slug);
  return { ok: true, status: confirm ? "CONFIRMED" : undefined };
}

export async function giveKudos(meetingId: string, kind: string): Promise<Result> {
  const user = await requireUser();
  if (!KUDOS.some((k) => k.id === kind)) return { error: "Unknown kudos." };
  const m = await db.meeting.findUnique({ where: { id: meetingId }, include: { event: { select: { slug: true } } } });
  if (!m || m.status !== "CONFIRMED" || (m.requesterId !== user.id && m.otherId !== user.id)) return { error: "You can only thank people you've met." };
  const toId = m.requesterId === user.id ? m.otherId : m.requesterId;
  await db.kudos.upsert({
    where: { meetingId_fromId: { meetingId, fromId: user.id } },
    create: { meetingId, fromId: user.id, toId, kind },
    update: { kind },
  });
  const kudoLabel = KUDOS.find((k) => k.id === kind)?.label ?? kind;
  notify(toId, "kudos", { title: `${user.name} sent you kudos`, body: `"${kudoLabel}" — keep up the great work!`, href: `/u/${toId}`, imageUrl: user.image });
  refresh(m.event?.slug);
  return { ok: true };
}

/** After an accepted meetup's time passes, both sides are asked "Did you meet?". Two yeses = confirmed meeting. */
export async function answerMeetup(meetupId: string, met: boolean): Promise<Result> {
  const user = await requireUser();
  const m = await db.meetupRequest.findUnique({ where: { id: meetupId }, include: { event: { select: { slug: true } } } });
  if (!m || m.status !== "ACCEPTED" || (m.fromId !== user.id && m.toId !== user.id)) return { error: "Meetup not found." };
  const isFrom = m.fromId === user.id;
  await db.meetupRequest.update({ where: { id: meetupId }, data: isFrom ? { fromMet: met } : { toMet: met } });
  let result: Result = { ok: true };
  if (met) result = await recordMet(user.id, isFrom ? m.toId : m.fromId, m.eventId, "meetup");
  refresh(m.event.slug);
  return result;
}

/** Post-event: "Did you get what you came for?" */
export async function submitOutcome(eventId: string, outcome: string, note?: string): Promise<Result> {
  const user = await requireUser();
  if (!OUTCOMES.some((o) => o.id === outcome)) return { error: "Pick an answer." };
  const att = await db.attendance.findUnique({ where: { userId_eventId: { userId: user.id, eventId } }, include: { event: { select: { slug: true, startsAt: true } } } });
  if (!att) return { error: "You weren't at this event." };
  if (att.event.startsAt > new Date()) return { error: "This event hasn't started yet." };
  await db.attendance.update({ where: { id: att.id }, data: { outcome, outcomeNote: note?.trim().slice(0, 280) || null, outcomeAt: new Date() } });
  refresh(att.event.slug);
  revalidatePath(`/dashboard/${att.event.slug}`, "layout");
  return { ok: true };
}

export async function dismissOutcome(eventId: string) {
  const user = await requireUser();
  await db.attendance.updateMany({ where: { userId: user.id, eventId, outcome: null }, data: { outcome: "SKIPPED", outcomeAt: new Date() } });
  revalidatePath("/home");
}
