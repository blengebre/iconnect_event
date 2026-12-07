"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { notify } from "@/lib/notifications";

/** Two users can interact only if they share at least one event. */
export async function sharesEvent(a: string, b: string) {
  if (a === b) return true;
  const shared = await db.attendance.findFirst({
    where: { userId: a, event: { attendances: { some: { userId: b } } } },
    select: { eventId: true },
  });
  return Boolean(shared);
}

export async function sendMessage(recipientId: string, body: string, eventId?: string | null) {
  const user = await requireUser();
  const text = body.trim().slice(0, 2000);
  if (!text) return { error: "Empty message." };
  if (!(await sharesEvent(user.id, recipientId))) return { error: "You can only message people from your events." };
  const msg = await db.message.create({ data: { senderId: user.id, recipientId, body: text, eventId: eventId || null } });
  notify(recipientId, "new_message", { title: `${user.name} sent you a message`, body: text.length > 80 ? text.slice(0, 77) + "…" : text, href: `/messages/${user.id}`, imageUrl: user.image });
  return { ok: true, id: msg.id };
}

export async function markRead(otherId: string) {
  const user = await requireUser();
  await db.message.updateMany({ where: { senderId: otherId, recipientId: user.id, readAt: null }, data: { readAt: new Date() } });
}

export type MeetupState = { error?: string; ok?: boolean };

export async function requestMeetup(_prev: MeetupState, formData: FormData): Promise<MeetupState> {
  const user = await requireUser();
  const toId = String(formData.get("toId") || "");
  const eventId = String(formData.get("eventId") || "");
  const spot = String(formData.get("spot") || "").trim().slice(0, 80);
  const note = String(formData.get("note") || "").trim().slice(0, 300);
  const proposedAt = new Date(String(formData.get("proposedAt") || ""));
  if (!toId || !eventId || !spot || isNaN(proposedAt.getTime())) return { error: "Pick a time and a spot." };
  const both = await db.attendance.count({ where: { eventId, userId: { in: [user.id, toId] } } });
  if (both < 2) return { error: "You both need to be in this event." };
  await db.meetupRequest.create({ data: { fromId: user.id, toId, eventId, spot, note: note || null, proposedAt } });
  await db.message.create({ data: { senderId: user.id, recipientId: toId, eventId, body: `Meetup request — ${spot} at ${proposedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}${note ? ` — ${note}` : ""}` } });
  revalidatePath("/meetups");
  return { ok: true };
}

export async function respondMeetup(id: string, status: "ACCEPTED" | "DECLINED" | "CANCELLED") {
  const user = await requireUser();
  const m = await db.meetupRequest.findUnique({ where: { id } });
  if (!m) return;
  if (status === "CANCELLED" ? m.fromId !== user.id : m.toId !== user.id) return;
  await db.meetupRequest.update({ where: { id }, data: { status } });
  const other = m.fromId === user.id ? m.toId : m.fromId;
  const text = status === "ACCEPTED" ? `Accepted your meetup at ${m.spot}. See you there!` : status === "DECLINED" ? `Sorry, I can't make the meetup at ${m.spot}.` : `Cancelled the meetup at ${m.spot}.`;
  await db.message.create({ data: { senderId: user.id, recipientId: other, eventId: m.eventId, body: text } });
  if (status === "ACCEPTED") {
    notify(other, "meetup_accepted", { title: `${user.name} accepted your meetup`, body: `See you at ${m.spot}!`, href: "/meetups", imageUrl: user.image });
  }
  revalidatePath("/meetups");
}

export async function saveConnection(targetId: string, eventId?: string | null) {
  const user = await requireUser();
  if (targetId === user.id) return;
  if (!(await sharesEvent(user.id, targetId))) return;
  await db.connection.upsert({
    where: { ownerId_targetId: { ownerId: user.id, targetId } },
    update: {},
    create: { ownerId: user.id, targetId, eventId: eventId || null },
  });
  revalidatePath("/connections");
  revalidatePath(`/u/${targetId}`);
}

export async function removeConnection(targetId: string) {
  const user = await requireUser();
  await db.connection.deleteMany({ where: { ownerId: user.id, targetId } });
  revalidatePath("/connections");
  revalidatePath(`/u/${targetId}`);
}

export async function saveNote(targetId: string, note: string) {
  const user = await requireUser();
  await db.connection.upsert({
    where: { ownerId_targetId: { ownerId: user.id, targetId } },
    update: { note: note.trim().slice(0, 500) || null },
    create: { ownerId: user.id, targetId, note: note.trim().slice(0, 500) || null },
  });
  revalidatePath("/connections");
  revalidatePath(`/u/${targetId}`);
}
