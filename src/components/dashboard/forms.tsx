"use client";
import { useActionState, useEffect, useRef, useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { addAgendaItem, deleteAgendaItem, deleteAnnouncement, postAnnouncement, type ActionState } from "@/actions/events";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function AnnouncementForm({ eventId }: { eventId: string }) {
  const [state, action, pending] = useActionState(postAnnouncement.bind(null, eventId), {} as ActionState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) { toast.success("Posted to all guests"); ref.current?.reset(); } if (state.error) toast.error(state.error); }, [state]);
  return (
    <form ref={ref} action={action} className="space-y-3">
      <textarea name="body" required maxLength={1000} rows={4} className="input" placeholder="Doors open at 5:30. Coffee at the back." />
      <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="pinned" className="h-4 w-4 rounded accent-[var(--accent)]" /> Pin to top</label>
      <Button type="submit" loading={pending} className="w-full">Post announcement</Button>
    </form>
  );
}

export function DeleteAnnouncement({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return <button disabled={pending} onClick={() => start(() => deleteAnnouncement(id))} aria-label="Delete" className="rounded-full p-2 text-tertiary hover:bg-red-tint hover:text-red"><Trash2 size={15} /></button>;
}

function toLocal(d: Date) { const pad = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }

export function AgendaForm({ eventId, start }: { eventId: string; start: string }) {
  const [state, action, pending] = useActionState(addAgendaItem.bind(null, eventId), {} as ActionState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) { toast.success("Session added"); ref.current?.reset(); } if (state.error) toast.error(state.error); }, [state]);
  const s = new Date(start);
  return (
    <form ref={ref} action={action} className="space-y-3">
      <Field label="Title"><input name="title" required className="input" placeholder="Opening keynote" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Starts"><input type="datetime-local" name="startsAt" required defaultValue={toLocal(s)} className="input" /></Field>
        <Field label="Ends"><input type="datetime-local" name="endsAt" required defaultValue={toLocal(new Date(s.getTime() + 45 * 60000))} className="input" /></Field>
      </div>
      <Field label="Speaker" optional><input name="speaker" className="input" placeholder="Meron Tadesse" /></Field>
      <Field label="Room / location" optional><input name="location" className="input" placeholder="Main stage" /></Field>
      <Button type="submit" loading={pending} className="w-full">Add session</Button>
    </form>
  );
}

export function DeleteAgenda({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return <button disabled={pending} onClick={() => start(() => deleteAgendaItem(id))} aria-label="Delete" className="rounded-full p-2 text-tertiary hover:bg-red-tint hover:text-red"><Trash2 size={15} /></button>;
}
