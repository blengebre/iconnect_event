"use client";
import { useTransition } from "react";
import { leaveEvent } from "@/actions/events";

export function LeaveButton({ slug }: { slug: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => { if (confirm("Leave this event? You'll lose access to the guest list and chats for it.")) start(() => leaveEvent(slug)); }} className="mt-3 w-full text-center text-[13px] text-tertiary hover:text-red">
      {pending ? "Leaving…" : "Can't make it anymore"}
    </button>
  );
}
