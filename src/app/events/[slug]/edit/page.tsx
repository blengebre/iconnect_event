import { notFound, redirect } from "next/navigation";
import { getEventContext } from "@/lib/events";
import { Shell } from "@/components/nav/shell";
import { EventForm } from "@/components/event/event-form";
import { DeleteEventButton } from "@/components/event/delete-event";

export const metadata = { title: "Edit event" };

export default async function EditEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.isOrganizer) redirect(`/e/${slug}`);
  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-end justify-between"><div><h1 className="font-display text-[32px] font-extrabold tracking-[-0.04em] sm:text-[40px]">Edit event</h1><p className="mt-1 text-[15px] text-secondary">{ctx.event.title}</p></div><DeleteEventButton eventId={ctx.event.id} /></div>
        <EventForm event={ctx.event} />
      </div>
    </Shell>
  );
}
