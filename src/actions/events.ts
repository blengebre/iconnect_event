"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireOnboardedUser, requireUser } from "@/lib/auth";
import { saveImage } from "@/lib/upload";
import { CATEGORIES, parseJoinQuestions, parseSO, type JoinAnswers } from "@/lib/constants";
import { slugify } from "@/lib/utils";
import { sendJoinNotificationEmail } from "@/lib/email";

export type ActionState = { error?: string; ok?: boolean };

const listField = z.string().transform((s) => { try { const v = JSON.parse(s); return Array.isArray(v) ? v.map(String).slice(0, 12) : []; } catch { return []; } });

const eventSchema = z.object({
  title: z.string().trim().min(3, "Give your event a title").max(90),
  tagline: z.string().trim().max(140).optional(),
  description: z.string().trim().min(20, "Tell people a bit more about the event (at least 20 characters)").max(4000),
  category: z.enum(CATEGORIES.map((c) => c.id) as [string, ...string[]]),
  venue: z.string().trim().min(2, "Where is it happening?").max(120),
  address: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, "Which city?").max(60),
  mapUrl: z.string().trim().optional(),
  startsAt: z.string().min(1, "When does it start?"),
  endsAt: z.string().min(1, "When does it end?"),
  capacity: z.string().optional(),
  tags: listField,
  coverChoice: z.string().optional(),
  isPublished: z.string().optional(),
  questions: z.string().optional().transform((s) => parseJoinQuestions(s)),
});

async function uniqueSlug(base: string, excludeId?: string) {
  let slug = slugify(base) || "event";
  let i = 1;
  while (true) {
    const found = await db.event.findUnique({ where: { slug } });
    if (!found || found.id === excludeId) return slug;
    slug = `${slugify(base)}-${++i}`;
  }
}

function parseDates(startsAt: string, endsAt: string) {
  const s = new Date(startsAt), e = new Date(endsAt);
  if (isNaN(s.getTime()) || isNaN(e.getTime())) return { error: "Please enter valid dates." };
  if (e <= s) return { error: "The event must end after it starts." };
  return { s, e };
}

export async function createEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireOnboardedUser("/events/new");
  const parsed = eventSchema.safeParse(Object.fromEntries(Array.from(formData.entries()).filter(([k]) => k !== "cover")));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const dates = parseDates(d.startsAt, d.endsAt);
  if ("error" in dates) return { error: dates.error };

  let coverImage = d.coverChoice || "/images/covers/party-lights.jpg";
  const file = formData.get("cover");
  if (file instanceof File && file.size > 0) {
    try { coverImage = (await saveImage(file, "cover")) ?? coverImage; } catch (e) { return { error: (e as Error).message }; }
  }

  const slug = await uniqueSlug(d.title);
  const event = await db.event.create({
    data: {
      slug, title: d.title, tagline: d.tagline || null, description: d.description, category: d.category, coverImage,
      venue: d.venue, address: d.address || null, city: d.city, mapUrl: d.mapUrl || null,
      startsAt: dates.s, endsAt: dates.e, capacity: d.capacity ? Number(d.capacity) || null : null,
      tags: JSON.stringify(d.tags), isPublished: d.isPublished !== "false", organizerId: user.id, questions: JSON.stringify(d.questions),
    },
  });
  // Organizers are attendees too, so they show up in the room and can chat.
  await db.attendance.create({ data: { userId: user.id, eventId: event.id, intent: "Hosting this event" } });
  redirect(`/dashboard/${event.slug}?created=1`);
}

export async function updateEvent(eventId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event || event.organizerId !== user.id) return { error: "You can't edit this event." };
  const parsed = eventSchema.safeParse(Object.fromEntries(Array.from(formData.entries()).filter(([k]) => k !== "cover")));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const dates = parseDates(d.startsAt, d.endsAt);
  if ("error" in dates) return { error: dates.error };

  let coverImage = d.coverChoice || event.coverImage;
  const file = formData.get("cover");
  if (file instanceof File && file.size > 0) {
    try { coverImage = (await saveImage(file, "cover")) ?? coverImage; } catch (e) { return { error: (e as Error).message }; }
  }
  await db.event.update({
    where: { id: eventId },
    data: {
      title: d.title, tagline: d.tagline || null, description: d.description, category: d.category, coverImage,
      venue: d.venue, address: d.address || null, city: d.city, mapUrl: d.mapUrl || null,
      startsAt: dates.s, endsAt: dates.e, capacity: d.capacity ? Number(d.capacity) || null : null,
      tags: JSON.stringify(d.tags), isPublished: d.isPublished !== "false", questions: JSON.stringify(d.questions),
    },
  });
  revalidatePath(`/e/${event.slug}`);
  revalidatePath(`/dashboard/${event.slug}`);
  redirect(`/dashboard/${event.slug}?saved=1`);
}

export async function deleteEvent(eventId: string) {
  const user = await requireUser();
  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event || event.organizerId !== user.id) return;
  await db.event.delete({ where: { id: eventId } });
  revalidatePath("/", "layout");
  redirect("/me/events");
}

export async function joinEvent(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slug = String(formData.get("slug") || "");
  const user = await requireOnboardedUser(`/e/${slug}/join`);
  const event = await db.event.findUnique({ where: { slug }, include: { _count: { select: { attendances: true } } } });
  if (!event) return { error: "Event not found." };
  if (event.capacity && event._count.attendances >= event.capacity) {
    const already = await db.attendance.findUnique({ where: { userId_eventId: { userId: user.id, eventId: event.id } } });
    if (!already) return { error: "This event is full." };
  }
  let goals: string[] = [];
  try { const g = JSON.parse(String(formData.get("goals") || "[]")); if (Array.isArray(g)) goals = g.map(String).slice(0, 8); } catch {}
  const intent = String(formData.get("intent") || "").trim().slice(0, 240) || null;

  // Seeking / offering for this event. Kept null when identical to the profile, so profile edits still flow through.
  const clean = (json: FormDataEntryValue | null) => parseSO(String(json || "[]")).map((x) => ({ c: x.c, t: x.t.trim() }));
  const seeking = clean(formData.get("seeking")), offering = clean(formData.get("offering"));
  const seekJson = JSON.stringify(seeking), offerJson = JSON.stringify(offering);
  const profileSeek = JSON.stringify(parseSO(user.seeking)), profileOffer = JSON.stringify(parseSO(user.offering));
  if (formData.get("saveToProfile") === "on") {
    await db.user.update({ where: { id: user.id }, data: { seeking: seekJson, offering: offerJson } });
  }
  const saved = formData.get("saveToProfile") === "on";
  const attSeek = saved || seekJson === profileSeek ? null : seekJson;
  const attOffer = saved || offerJson === profileOffer ? null : offerJson;

  const target = Number(formData.get("goalTarget") || 0);
  const goalTarget = Number.isInteger(target) && target > 0 && target <= 20 ? target : null;

  // Custom organizer questions: keep only answers to questions that exist, in the right shape.
  let rawAnswers: Record<string, unknown> = {};
  try { const v = JSON.parse(String(formData.get("answers") || "{}")); if (v && typeof v === "object") rawAnswers = v; } catch {}
  const answers: JoinAnswers = {};
  for (const q of parseJoinQuestions(event.questions)) {
    const a = rawAnswers[q.id];
    if (q.type === "text" && typeof a === "string" && a.trim()) answers[q.id] = a.trim().slice(0, 300);
    if (q.type === "single" && typeof a === "string" && q.options.includes(a)) answers[q.id] = a;
    if (q.type === "multi" && Array.isArray(a)) { const picked = a.map(String).filter((x) => q.options.includes(x)); if (picked.length) answers[q.id] = picked; }
  }

  const question = String(formData.get("question") || "").trim().slice(0, 280) || null;
  const questionKind = formData.get("questionKind") === "ROOM" ? "ROOM" : "STAGE";

  const before = await db.attendance.findUnique({ where: { userId_eventId: { userId: user.id, eventId: event.id } }, select: { question: true } });
  const data = { goals: JSON.stringify(goals), intent, seeking: attSeek, offering: attOffer, goalTarget, answers: JSON.stringify(answers), question };
  await db.attendance.upsert({
    where: { userId_eventId: { userId: user.id, eventId: event.id } },
    update: data,
    create: { userId: user.id, eventId: event.id, ...data },
  });
  // The join question goes straight onto the questions board so others can upvote or help.
  if (question && question.length >= 5 && question !== before?.question) {
    await db.eventQuestion.create({ data: { eventId: event.id, authorId: user.id, kind: questionKind, body: question } });
  }
  if (!before) {
    const organizer = await db.user.findUnique({ where: { id: event.organizerId }, select: { email: true, name: true } });
    if (organizer?.email && event.organizerId !== user.id) {
      const count = await db.attendance.count({ where: { eventId: event.id } });
      sendJoinNotificationEmail(organizer.email, organizer.name, user.name || "Someone", event.title, slug, count).catch(() => {});
    }
  }
  revalidatePath(`/e/${slug}`, "layout");
  revalidatePath(`/dashboard/${slug}`, "layout");
  redirect(`/e/${slug}?joined=${before ? "updated" : "1"}`);
}

export async function leaveEvent(slug: string) {
  const user = await requireUser();
  const event = await db.event.findUnique({ where: { slug } });
  if (!event || event.organizerId === user.id) return;
  await db.attendance.deleteMany({ where: { userId: user.id, eventId: event.id } });
  revalidatePath(`/e/${slug}`, "layout");
  redirect(`/e/${slug}`);
}

export async function toggleVisibility(slug: string, hidden: boolean) {
  const user = await requireUser();
  const event = await db.event.findUnique({ where: { slug } });
  if (!event) return;
  await db.attendance.updateMany({ where: { userId: user.id, eventId: event.id }, data: { hidden } });
  revalidatePath(`/e/${slug}`, "layout");
}

/** Self check-in from the attendee's pass, or organizer scanning a pass. */
export async function checkInByPass(passCode: string) {
  const user = await requireUser();
  const att = await db.attendance.findUnique({ where: { passCode }, include: { event: true } });
  if (!att) return { error: "Pass not found." };
  const isOrganizer = att.event.organizerId === user.id;
  if (!isOrganizer && att.userId !== user.id) return { error: "Only the organizer can check in this guest." };
  if (!att.checkedInAt) await db.attendance.update({ where: { id: att.id }, data: { checkedInAt: new Date() } });
  revalidatePath(`/e/${att.event.slug}`, "layout");
  revalidatePath(`/dashboard/${att.event.slug}`, "layout");
  return { ok: true };
}

/** Organizer marks a guest present/absent from the dashboard. */
export async function setCheckedIn(attendanceId: string, checkedIn: boolean) {
  const user = await requireUser();
  const att = await db.attendance.findUnique({ where: { id: attendanceId }, include: { event: true } });
  if (!att || att.event.organizerId !== user.id) return;
  await db.attendance.update({ where: { id: attendanceId }, data: { checkedInAt: checkedIn ? new Date() : null } });
  revalidatePath(`/dashboard/${att.event.slug}`, "layout");
}

export async function removeGuest(attendanceId: string) {
  const user = await requireUser();
  const att = await db.attendance.findUnique({ where: { id: attendanceId }, include: { event: true } });
  if (!att || att.event.organizerId !== user.id || att.userId === user.id) return;
  await db.attendance.delete({ where: { id: attendanceId } });
  revalidatePath(`/dashboard/${att.event.slug}`, "layout");
}

export async function postAnnouncement(eventId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event || event.organizerId !== user.id) return { error: "Not allowed." };
  const body = String(formData.get("body") || "").trim();
  if (body.length < 2) return { error: "Write something first." };
  await db.announcement.create({ data: { eventId, body: body.slice(0, 1000), pinned: formData.get("pinned") === "on" } });
  revalidatePath(`/e/${event.slug}`, "layout");
  revalidatePath(`/dashboard/${event.slug}`, "layout");
  return { ok: true };
}

export async function deleteAnnouncement(id: string) {
  const user = await requireUser();
  const a = await db.announcement.findUnique({ where: { id }, include: { event: true } });
  if (!a || a.event.organizerId !== user.id) return;
  await db.announcement.delete({ where: { id } });
  revalidatePath(`/e/${a.event.slug}`, "layout");
  revalidatePath(`/dashboard/${a.event.slug}`, "layout");
}

export async function addAgendaItem(eventId: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event || event.organizerId !== user.id) return { error: "Not allowed." };
  const title = String(formData.get("title") || "").trim();
  const startsAt = new Date(String(formData.get("startsAt") || ""));
  const endsAt = new Date(String(formData.get("endsAt") || ""));
  if (!title) return { error: "Give the session a title." };
  if (isNaN(startsAt.getTime()) || isNaN(endsAt.getTime()) || endsAt <= startsAt) return { error: "Check the session times." };
  await db.agendaItem.create({ data: { eventId, title: title.slice(0, 120), speaker: String(formData.get("speaker") || "").trim() || null, location: String(formData.get("location") || "").trim() || null, startsAt, endsAt } });
  revalidatePath(`/e/${event.slug}`, "layout");
  revalidatePath(`/dashboard/${event.slug}`, "layout");
  return { ok: true };
}

export async function deleteAgendaItem(id: string) {
  const user = await requireUser();
  const a = await db.agendaItem.findUnique({ where: { id }, include: { event: true } });
  if (!a || a.event.organizerId !== user.id) return;
  await db.agendaItem.delete({ where: { id } });
  revalidatePath(`/e/${a.event.slug}`, "layout");
  revalidatePath(`/dashboard/${a.event.slug}`, "layout");
}
