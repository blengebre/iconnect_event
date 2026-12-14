"use client";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { askQuestion, type AskState } from "@/actions/questions";
import { Button } from "@/components/ui/button";
import { Send } from "lucide-react";

export function AskForm({ slug, kind, agenda, placeholder }: { slug: string; kind: "STAGE" | "ROOM"; agenda: Array<{ id: string; title: string; speaker: string | null }>; placeholder?: string }) {
  const [state, action, pending] = useActionState(askQuestion, {} as AskState);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) { ref.current?.reset(); toast.success(kind === "STAGE" ? "Question posted — rally some upvotes!" : "Posted — the room will see it."); }
    if (state.error) toast.error(state.error);
  }, [state, kind]);
  return (
    <form ref={ref} action={action} className="rounded-3xl border border-separator bg-elevated p-4 shadow-sm">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="kind" value={kind} />
      <textarea name="body" required minLength={5} maxLength={280} rows={2} className="input resize-none border-0 bg-sunken"
        placeholder={placeholder ?? (kind === "STAGE" ? "Ask the speakers something…" : "Ask the room — who can help with…")} aria-label="Your question" />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {kind === "STAGE" && agenda.length > 0 && (
          <select name="agendaItemId" className="input !h-9 !w-auto !py-0 text-[13px]" defaultValue="" aria-label="Session">
            <option value="">Any session</option>
            {agenda.map((a) => <option key={a.id} value={a.id}>{a.title}{a.speaker ? ` — ${a.speaker}` : ""}</option>)}
          </select>
        )}
        {kind === "STAGE" && (
          <label className="flex items-center gap-1.5 text-[13px] text-secondary"><input type="checkbox" name="anonymous" className="h-4 w-4 accent-[var(--accent)]" /> Ask anonymously</label>
        )}
        <Button type="submit" size="sm" loading={pending} className="ml-auto"><Send size={14} /> {kind === "STAGE" ? "Ask" : "Post"}</Button>
      </div>
    </form>
  );
}
