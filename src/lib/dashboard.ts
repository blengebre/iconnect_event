import "server-only";
import { notFound, redirect } from "next/navigation";
import { getEventContext, getAttendees } from "./events";

export async function requireOrganizer(slug: string) {
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(`/dashboard/${slug}`)}`);
  if (!ctx.isOrganizer) redirect(`/e/${slug}`);
  const attendees = await getAttendees(ctx.event.id);
  return { ...ctx, user: ctx.user, attendees };
}
