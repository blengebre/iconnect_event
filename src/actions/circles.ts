"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { circleAccess, makeCircles, placeGuest, startNextRound } from "@/lib/circles";
import { CHALLENGES, isChallengeId } from "@/lib/challenge-defs";
import { markGroupRead } from "@/lib/groups";
import { parseList } from "@/lib/utils";
import { circleName, CIRCLE_SIZES } from "@/lib/circle-groups";
import { notifyMany } from "@/lib/notifications";

type Result = { ok?: boolean; error?: string };

async function hostEvent(eventId: string) {
  const user = await requireUser();
  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event || event.organizerId !== user.id) return null;
  return event;
}

function refresh(slug: string) {
  revalidatePath(`/dashboard/${slug}/circles`);
  revalidatePath(`/e/${slug}`, "layout");
  revalidatePath("/home");
}

/** The per-event switch, plus circle size. Turning circles on the first time also makes them. */
export async function setCircles(eventId: string, enabled: boolean, size?: number): Promise<Result & { made?: number }> {
  const event = await hostEvent(eventId);
  if (!event) return { error: "Only the host can change circles." };
  const circleSize = size && (CIRCLE_SIZES as readonly number[]).includes(size) ? size : event.circleSize;
  const updated = await db.event.update({ where: { id: eventId }, data: { circlesEnabled: enabled, circleSize } });
  let made: number | undefined;
  if (enabled && (await db.circle.count({ where: { eventId, round: updated.circleRound } })) === 0) {
    made = await makeCircles(updated);
    if (made) {
      const members = await db.circleMember.findMany({ where: { eventId }, select: { userId: true } });
      notifyMany(members.map((m) => m.userId), "circle_match", { title: "You've been placed in a circle!", body: `Your group at ${event.title} is ready. Meet your circle now.`, href: `/e/${event.slug}/circle` });
    }
  }
  refresh(event.slug);
  return { ok: true, made };
}

/** Regroup everyone who isn't locked. */
export async function remakeCircles(eventId: string): Promise<Result & { made?: number }> {
  const event = await hostEvent(eventId);
  if (!event) return { error: "Only the host can change circles." };
  if (!event.circlesEnabled) return { error: "Turn circles on first." };
  const made = await makeCircles(event);
  refresh(event.slug);
  return { ok: true, made };
}

/** Seat everyone who joined after the circles were made. */
export async function seatNewGuests(eventId: string): Promise<Result & { seated?: number }> {
  const event = await hostEvent(eventId);
  if (!event) return { error: "Only the host can change circles." };
  const seatedIds = new Set((await db.circleMember.findMany({ where: { eventId }, select: { userId: true } })).map((m) => m.userId));
  const guests = await db.attendance.findMany({ where: { eventId, hidden: false, userId: { not: event.organizerId } }, select: { userId: true }, orderBy: { joinedAt: "asc" } });
  let seated = 0;
  for (const g of guests) if (!seatedIds.has(g.userId) && (await placeGuest(event, g.userId))) seated++;
  refresh(event.slug);
  return { ok: true, seated };
}

/** Move a guest to another circle. A guest the host placed by hand is locked there. */
export async function moveToCircle(eventId: string, userId: string, circleId: string): Promise<Result> {
  const event = await hostEvent(eventId);
  if (!event) return { error: "Only the host can change circles." };
  const circle = await db.circle.findUnique({ where: { id: circleId } });
  if (!circle || circle.eventId !== eventId || circle.round !== event.circleRound) return { error: "That circle is gone. Refresh the page." };
  const guest = await db.attendance.findUnique({ where: { userId_eventId: { userId, eventId } } });
  if (!guest) return { error: "That guest left the event." };
  await db.circleMember.upsert({
    where: { eventId_userId: { eventId, userId } },
    create: { eventId, userId, circleId, locked: true },
    update: { circleId, locked: true },
  });
  refresh(event.slug);
  return { ok: true };
}

export async function setLocked(eventId: string, userId: string, locked: boolean): Promise<Result> {
  const event = await hostEvent(eventId);
  if (!event) return { error: "Only the host can change circles." };
  await db.circleMember.updateMany({ where: { eventId, userId }, data: { locked } });
  refresh(event.slug);
  return { ok: true };
}

export async function updateCircle(circleId: string, data: { spot?: string; name?: string }): Promise<Result> {
  const circle = await db.circle.findUnique({ where: { id: circleId } });
  if (!circle) return { error: "That circle is gone." };
  const event = await hostEvent(circle.eventId);
  if (!event) return { error: "Only the host can change circles." };
  const spot = data.spot === undefined ? undefined : data.spot.trim().slice(0, 60) || null;
  const name = data.name === undefined ? undefined : data.name.trim().slice(0, 40) || circle.name;
  await db.circle.update({ where: { id: circleId }, data: { spot, name } });
  refresh(event.slug);
  return { ok: true };
}

/** An empty circle the host can drag people into. */
export async function addCircle(eventId: string): Promise<Result> {
  const event = await hostEvent(eventId);
  if (!event) return { error: "Only the host can change circles." };
  const last = await db.circle.findFirst({ where: { eventId, round: event.circleRound }, orderBy: { position: "desc" } });
  const position = (last?.position ?? 0) + 1;
  await db.circle.create({ data: { eventId, round: event.circleRound, name: circleName(position), spot: `Table ${position}`, position } });
  refresh(event.slug);
  return { ok: true };
}

/** Remove an empty circle. */
export async function deleteCircle(circleId: string): Promise<Result> {
  const circle = await db.circle.findUnique({ where: { id: circleId }, include: { _count: { select: { members: true } } } });
  if (!circle) return { ok: true };
  const event = await hostEvent(circle.eventId);
  if (!event) return { error: "Only the host can change circles." };
  if (circle._count.members > 0) return { error: "Move everyone out first." };
  await db.circle.delete({ where: { id: circleId } });
  refresh(event.slug);
  return { ok: true };
}

const ROUND_MINUTES = [5, 10, 15, 20, 30, 45, 60];
const minutesOrNull = (m: number | null) => (m && ROUND_MINUTES.includes(m) ? m : null);

/** End this round and regroup everyone with people they haven't sat with yet. */
export async function startRound(eventId: string, minutes: number | null): Promise<Result & { round?: number; made?: number }> {
  const event = await hostEvent(eventId);
  if (!event) return { error: "Only the host can change circles." };
  if (!event.circlesEnabled) return { error: "Turn circles on first." };
  const r = await startNextRound(event, minutesOrNull(minutes));
  refresh(event.slug);
  revalidatePath(`/e/${event.slug}/screen`);
  return { ok: true, ...r };
}

/** Start, restart or stop the timer for the current round. */
export async function setRoundTimer(eventId: string, minutes: number | null): Promise<Result> {
  const event = await hostEvent(eventId);
  if (!event) return { error: "Only the host can change circles." };
  const m = minutesOrNull(minutes);
  await db.event.update({ where: { id: eventId }, data: { circleRoundEndsAt: m ? new Date(Date.now() + m * 60e3) : null } });
  refresh(event.slug);
  return { ok: true };
}

/** Switch one room challenge on or off for this event. */
export async function setChallenge(eventId: string, id: string, on: boolean): Promise<Result> {
  const event = await hostEvent(eventId);
  if (!event) return { error: "Only the host can change challenges." };
  if (!isChallengeId(id)) return { error: "Unknown challenge." };
  const off = new Set(parseList(event.challengesOff).filter(isChallengeId));
  if (on) off.delete(id); else off.add(id);
  await db.event.update({ where: { id: eventId }, data: { challengesOff: JSON.stringify(CHALLENGES.map((c) => c.id).filter((c) => off.has(c))) } });
  refresh(event.slug);
  return { ok: true };
}

export async function postCircleMessage(circleId: string, body: string): Promise<Result & { id?: string; createdAt?: string }> {
  const user = await requireUser();
  const text = body.trim().slice(0, 2000);
  if (!text) return { error: "Empty message." };
  const access = await circleAccess(circleId, user.id);
  if (!access) return { error: "You're not in this circle." };
  const msg = await db.circleMessage.create({ data: { circleId, senderId: user.id, body: text } });
  await markGroupRead(circleId, user.id);
  return { ok: true, id: msg.id, createdAt: msg.createdAt.toISOString() };
}

/** Hide a group from your list (or bring it back). You stay a member and can open it any time. */
export async function setGroupHidden(circleId: string, hidden: boolean): Promise<Result> {
  const user = await requireUser();
  const access = await circleAccess(circleId, user.id);
  if (!access || access.host) return { error: "You're not in this group." };
  await db.circleRead.upsert({
    where: { circleId_userId: { circleId, userId: user.id } },
    create: { circleId, userId: user.id, hidden },
    update: { hidden },
  });
  revalidatePath("/groups");
  revalidatePath(`/groups/${circleId}`);
  return { ok: true };
}
