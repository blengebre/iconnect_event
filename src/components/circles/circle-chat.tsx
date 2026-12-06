"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { postCircleMessage } from "@/actions/circles";
import { Avatar } from "@/components/ui/avatar";
import { cn, firstName } from "@/lib/utils";

type Msg = { id: string; senderId: string; body: string; createdAt: string; pending?: boolean };
type Person = { name: string; image: string | null; host?: boolean };

function timeLabel(iso: string) {
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/** Group chat for one circle. Polls every 3s while the tab is visible. */
export function CircleChat({ circleId, circleName, meId, people, initial }: { circleId: string; circleName: string; meId: string; people: Record<string, Person>; initial: Msg[] }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const lastAt = useRef<string | null>(initial.at(-1)?.createdAt ?? null);

  // Scroll the message list itself, not the page, so the chat never yanks the window.
  const scrollDown = useCallback(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }, []);
  useEffect(() => { scrollDown(); }, [scrollDown]);

  useEffect(() => {
    let stop = false;
    async function tick() {
      if (stop || document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/circles/${circleId}/messages${lastAt.current ? `?after=${encodeURIComponent(lastAt.current)}` : ""}`, { cache: "no-store" });
        if (!res.ok) return;
        const { messages: fresh } = (await res.json()) as { messages: Msg[] };
        if (!fresh.length) return;
        setMessages((prev) => {
          const ids = new Set(prev.map((m) => m.id));
          const add = fresh.filter((m) => !ids.has(m.id));
          return add.length ? [...prev, ...add] : prev;
        });
        lastAt.current = fresh.at(-1)!.createdAt;
        setTimeout(scrollDown, 30);
      } catch { /* offline: try again next tick */ }
    }
    const id = setInterval(tick, 3000);
    return () => { stop = true; clearInterval(id); };
  }, [circleId, scrollDown]);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    const temp: Msg = { id: `tmp-${Date.now()}`, senderId: meId, body, createdAt: new Date().toISOString(), pending: true };
    setMessages((m) => [...m, temp]);
    setDraft("");
    setTimeout(scrollDown, 30);
    const r = await postCircleMessage(circleId, body);
    if (r.error || !r.id) {
      toast.error(r.error ?? "Couldn't send that.");
      setMessages((m) => m.filter((x) => x.id !== temp.id));
      setDraft(body);
    } else {
      // The poller may already have fetched the saved copy; keep one.
      setMessages((m) => m.some((x) => x.id === r.id) ? m.filter((x) => x.id !== temp.id) : m.map((x) => (x.id === temp.id ? { ...x, id: r.id!, createdAt: r.createdAt!, pending: false } : x)));
    }
    setSending(false);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={listRef} className="scroll-thin min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <p className="text-[15px] font-semibold">Start the {circleName} chat</p>
            <p className="mt-1 text-[13px] text-secondary">Say who you are and what you&apos;re hoping to get from today. Agree where to meet.</p>
          </div>
        )}
        {messages.map((m, i) => {
          const mine = m.senderId === meId;
          const who = people[m.senderId] ?? { name: "Former member", image: null };
          const prev = messages[i - 1];
          const grouped = prev && prev.senderId === m.senderId && new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < 3 * 60000;
          const showTime = !prev || new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() > 20 * 60000;
          return (
            <div key={m.id}>
              {showTime && <div className="my-3 text-center text-[11px] font-medium text-tertiary">{timeLabel(m.createdAt)}</div>}
              <div className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start", grouped ? "mt-0.5" : "mt-2")}>
                {!mine && <span className="w-7 shrink-0">{!grouped && <Avatar name={who.name} src={who.image} size={28} />}</span>}
                <div className={cn("max-w-[78%]", mine && "text-right")}>
                  {!mine && !grouped && <div className="mb-0.5 ml-1 text-[12px] font-semibold text-secondary">{firstName(who.name)}{who.host && <span className="ml-1 rounded-full bg-accent-tint px-1.5 py-px text-[10px] font-bold uppercase text-accent">Host</span>}</div>}
                  <div className={cn("inline-block whitespace-pre-wrap break-words rounded-[20px] px-3.5 py-2 text-left text-[15px] leading-snug", mine ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-sunken text-fg", m.pending && "opacity-60")}>{m.body}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <form onSubmit={submit} className="flex items-end gap-2 border-t border-separator p-3">
        <label htmlFor="circle-draft" className="sr-only">Message {circleName}</label>
        <textarea id="circle-draft" value={draft} onChange={(e) => setDraft(e.target.value)} rows={1} maxLength={2000}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          placeholder={`Message ${circleName}…`} className="input max-h-40 min-h-[44px] flex-1 resize-none rounded-[22px] py-2.5" />
        <button type="submit" disabled={!draft.trim() || sending} aria-label="Send" className="focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white transition active:scale-95 disabled:opacity-40"><Send size={18} /></button>
      </form>
    </div>
  );
}
