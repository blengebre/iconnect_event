import { notFound, redirect } from "next/navigation";
import { getEventContext, getAttendees } from "@/lib/events";
import { Shell } from "@/components/nav/shell";
import { EventSubHeader } from "@/components/event/event-header";
import { GuestList } from "@/components/event/guest-list";
import { parseList } from "@/lib/utils";

export const metadata = { title: "Guests" };

export default async function GuestsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(`/e/${slug}/guests`)}`);
  if (!ctx.isAttendee) redirect(`/e/${slug}`);
  const attendees = await getAttendees(ctx.event.id);
  const guests = attendees.map((a) => ({
    id: a.userId, name: a.user.name, image: a.user.image, headline: a.user.headline, title: a.user.title, company: a.user.company, city: a.user.city,
    status: a.user.status, roles: a.user.roles, interests: a.user.interests, industry: a.user.industry, intent: a.intent, goals: parseList(a.goals),
    checkedIn: Boolean(a.checkedInAt), joinedAt: a.joinedAt.toISOString(), isOrganizer: a.userId === ctx.event.organizerId,
  }));
  return (
    <Shell wide>
      <EventSubHeader event={ctx.event} isOrganizer={ctx.isOrganizer} active="guests" />
      <GuestList guests={guests} slug={slug} meId={ctx.user.id} myInterests={parseList(ctx.user.interests)} />
    </Shell>
  );
}
