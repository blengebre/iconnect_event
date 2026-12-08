import { requireOnboardedUser } from "@/lib/auth";
import { Shell } from "@/components/nav/shell";
import { EventForm } from "@/components/event/event-form";

export const metadata = { title: "Create an event" };

export default async function NewEventPage() {
  await requireOnboardedUser("/events/new");
  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <div className="mb-8"><h1 className="font-display text-[32px] font-extrabold tracking-[-0.04em] sm:text-[40px]">Create an event</h1><p className="mt-1 text-[15px] text-secondary">Invite page, QR poster and dashboard, the moment you save.</p></div>
        <EventForm />
      </div>
    </Shell>
  );
}
