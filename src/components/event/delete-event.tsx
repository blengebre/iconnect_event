"use client";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteEvent } from "@/actions/events";

export function DeleteEventButton({ eventId }: { eventId: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => { if (confirm("Delete this event and all its guest data? This can't be undone.")) start(() => deleteEvent(eventId)); }} className="inline-flex items-center gap-1.5 text-[13px] text-tertiary hover:text-red">
      <Trash2 size={14} /> {pending ? "Deleting…" : "Delete event"}
    </button>
  );
}
