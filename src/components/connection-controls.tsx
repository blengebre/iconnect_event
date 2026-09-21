"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { BookmarkPlus, BookmarkCheck, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { removeConnection, saveConnection, saveNote } from "@/actions/social";

export function ConnectionControls({ targetId, eventId, saved, note }: { targetId: string; eventId?: string | null; saved: boolean; note: string }) {
  const [isSaved, setSaved] = useState(saved);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(note);
  const [pending, start] = useTransition();
  return (
    <>
      <Button size="sm" variant={isSaved ? "secondary" : "outline"} loading={pending} onClick={() => start(async () => {
        if (isSaved) { await removeConnection(targetId); setSaved(false); toast("Removed from your people"); }
        else { await saveConnection(targetId, eventId); setSaved(true); toast.success("Saved to your people"); }
      })}>{isSaved ? <BookmarkCheck size={15} /> : <BookmarkPlus size={15} />} {isSaved ? "Saved" : "Save"}</Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}><StickyNote size={15} /> Note</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Private note">
        <p className="mb-3 text-[14px] text-secondary">Only you can see this. Handy for remembering what you talked about.</p>
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} className="input" maxLength={500} placeholder="Met at the coffee corner. Follow up next week." />
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button loading={pending} onClick={() => start(async () => { await saveNote(targetId, draft); setSaved(true); setOpen(false); toast.success("Note saved"); })}>Save note</Button>
        </div>
      </Modal>
    </>
  );
}
