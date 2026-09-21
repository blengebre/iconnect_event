"use client";
import { useActionState, useState } from "react";
import { toast } from "sonner";
import { Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Field } from "@/components/ui/field";
import { requestMeetup, type MeetupState } from "@/actions/social";
import { MEETUP_SPOTS } from "@/lib/constants";
import { firstName } from "@/lib/utils";

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function MeetupButton({ toId, toName, eventId, eventStart, eventEnd, size = "sm", variant = "outline" }: { toId: string; toName: string; eventId: string; eventStart: string; eventEnd: string; size?: "sm" | "md"; variant?: "outline" | "secondary" | "primary" }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async (prev: MeetupState, fd: FormData) => {
    const r = await requestMeetup(prev, fd);
    if (r.ok) { setOpen(false); toast.success(`Meetup request sent to ${firstName(toName)}`); }
    return r;
  }, {} as MeetupState);
  const [defaultTime] = useState(() => {
    const start = new Date(eventStart), end = new Date(eventEnd), now = new Date();
    return now > start && now < end ? new Date(Math.ceil((now.getTime() + 15 * 60000) / (15 * 60000)) * 15 * 60000) : new Date(start.getTime() + 30 * 60000);
  });
  const start = new Date(eventStart), end = new Date(eventEnd);
  return (
    <>
      <Button size={size} variant={variant} onClick={() => setOpen(true)}><Handshake size={15} /> Meet up</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Meet ${firstName(toName)} in person`}>
        <form action={action} className="space-y-4">
          <input type="hidden" name="toId" value={toId} />
          <input type="hidden" name="eventId" value={eventId} />
          <Field label="When"><input type="datetime-local" name="proposedAt" defaultValue={toLocalInput(defaultTime)} min={toLocalInput(start)} max={toLocalInput(end)} required className="input" /></Field>
          <Field label="Where at the venue">
            <input name="spot" list="spots" required className="input" placeholder="Coffee corner" defaultValue={MEETUP_SPOTS[0]} />
            <datalist id="spots">{MEETUP_SPOTS.map((s) => <option key={s} value={s} />)}</datalist>
          </Field>
          <Field label="Note" optional><input name="note" className="input" maxLength={300} placeholder="Would love to hear about your fundraising process" /></Field>
          {state.error && <p className="text-[14px] text-red">{state.error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" loading={pending}>Send request</Button></div>
        </form>
      </Modal>
    </>
  );
}
