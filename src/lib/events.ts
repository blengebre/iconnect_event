import "server-only";
import { cache } from "react";
import { db } from "./db";
import { getCurrentUser } from "./auth";

export const getEventBySlug = cache(async (slug: string) => {
  return db.event.findUnique({
    where: { slug },
    include: {
      organizer: { select: { id: true, name: true, image: true, headline: true, company: true } },
      _count: { select: { attendances: true } },
    },
  });
});

/** Event + the viewer's relationship to it (organizer / attendee / stranger). */
export const getEventContext = cache(async (slug: string) => {
  const [event, user] = await Promise.all([getEventBySlug(slug), getCurrentUser()]);
  if (!event) return null;
  const attendance = user ? await db.attendance.findUnique({ where: { userId_eventId: { userId: user.id, eventId: event.id } } }) : null;
  const isOrganizer = Boolean(user && event.organizerId === user.id);
  return { event, user, attendance, isOrganizer, isAttendee: Boolean(attendance) || isOrganizer };
});

export const attendeeSelect = {
  id: true, name: true, image: true, headline: true, title: true, company: true, bio: true, city: true, industry: true,
  status: true, interests: true, skills: true, roles: true, lookingFor: true, seeking: true, offering: true, linkedin: true, website: true, twitter: true,
} as const;

export const getAttendees = cache(async (eventId: string) => {
  return db.attendance.findMany({
    where: { eventId, hidden: false },
    include: { user: { select: attendeeSelect } },
    orderBy: { joinedAt: "desc" },
  });
});

export const upcomingEventsWhere = () => ({ isPublished: true, endsAt: { gte: new Date() } });
