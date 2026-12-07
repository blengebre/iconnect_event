import "server-only";
import { cache } from "react";
import { db } from "./db";

export type NotifKind =
  | "meeting_request"    // someone says they met you
  | "meeting_confirmed"  // other person confirmed meeting
  | "kudos"              // someone gave you kudos
  | "circle_match"       // you were placed in a circle
  | "circle_message"     // new message in your circle
  | "event_reminder"     // event starts soon
  | "event_joined"       // someone joined your event (organizer)
  | "badge_earned"       // you earned a new badge
  | "new_message"        // DM received
  | "question_upvote"    // your question got upvoted
  | "meetup_accepted"    // your meetup request was accepted
  | "level_up";          // you leveled up

export async function notify(userId: string, kind: NotifKind, opts: { title: string; body: string; href?: string; imageUrl?: string | null }) {
  return db.notification.create({
    data: { userId, kind, title: opts.title, body: opts.body, href: opts.href ?? null, imageUrl: opts.imageUrl ?? null },
  });
}

export async function notifyMany(userIds: string[], kind: NotifKind, opts: { title: string; body: string; href?: string; imageUrl?: string | null }) {
  if (userIds.length === 0) return;
  return db.notification.createMany({
    data: userIds.map((userId) => ({ userId, kind, title: opts.title, body: opts.body, href: opts.href ?? null, imageUrl: opts.imageUrl ?? null })),
  });
}

export const getUnreadCount = cache(async (userId: string) => {
  return db.notification.count({ where: { userId, readAt: null } });
});

export async function getNotifications(userId: string, take = 30, cursor?: string) {
  return db.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
  });
}

export async function markRead(userId: string, ids: string[]) {
  return db.notification.updateMany({
    where: { id: { in: ids }, userId, readAt: null },
    data: { readAt: new Date() },
  });
}

export async function markAllRead(userId: string) {
  return db.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
