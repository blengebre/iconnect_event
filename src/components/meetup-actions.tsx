"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { respondMeetup } from "@/actions/social";
import { Check, X, MessageCircle } from "lucide-react";

export function MeetupActions({ id, status, mine, otherId }: { id: string; status: string; mine: boolean; otherId: string }) {
  const [pending, start] = useTransition();
  if (status === "PENDING" && !mine) {
    return (
      <div className="flex gap-2">
        <Button size="sm" loading={pending} onClick={() => start(async () => { await respondMeetup(id, "ACCEPTED"); toast.success("Accepted — see you there"); })}><Check size={15} /> Accept</Button>
        <Button size="sm" variant="secondary" loading={pending} onClick={() => start(async () => { await respondMeetup(id, "DECLINED"); toast("Declined"); })}><X size={15} /> Decline</Button>
      </div>
    );
  }
  if (status === "PENDING" && mine) {
    return <Button size="sm" variant="ghost" loading={pending} onClick={() => start(async () => { await respondMeetup(id, "CANCELLED"); toast("Cancelled"); })}>Cancel</Button>;
  }
  return <Button size="sm" variant="secondary" href={`/messages/${otherId}`}><MessageCircle size={15} /> Chat</Button>;
}
