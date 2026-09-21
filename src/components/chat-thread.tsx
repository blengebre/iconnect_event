"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { sendMessage } from "@/actions/social";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Msg = { id: string; senderId: string; body: string; createdAt: string; pending?: boolean };

function timeLabel(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function ChatThread({ meId, otherId, otherName, otherImage, eventId, initial }: { meId: string; otherId: string; otherName: string; otherImage?: string | null; eventId: string | null; initial: Msg[] }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastAt = useRef<string | null>(initial.length ? initial[initial.length - 1].createdAt : null);

  const scrollDown = useCallback((smooth = true) => bottomRef.current?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "end" }), []);
  useEffect(() => { scrollDown(false); }, [scrollDown]);

  // Poll for new messages (lightweight, every 3s while the tab is visible)
  useEffect(() => {
    let stop = false;
    async function tick() {
      if (stop || document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/messages?with=${otherId}${lastAt.current ? `&after=${encodeURIComponent(lastAt.current)}` : ""}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { messages: Msg[] };
        if (data.messages.length) {
          setMessages((prev) => {
            const ids = new Set(prev.filter((m) => !m.pending).map((m) => m.id));
            const fresh = data.messages.filter((m) => !ids.has(m.id));
            if (!fresh.length) return prev;
            // Replace optimistic copies with server versions
            const withoutPending = prev.filter((m) => !(m.pending && fresh.some((f) => f.senderId === meId && f.body === m.body)));
            return [...withoutPending, ...fresh];
          });
          lastAt.current = data.messages[data.messages.length - 1].createdAt;
          setTimeout(() => scrollDown(), 50);
        }
      } catch { /* offline, try again */ }
    }
    const id = setInterval(tick, 3000);
    return () => { stop = true; clearInterval(id); };
  }, [otherId, meId, scrollDown]);

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    const temp: Msg = { id: `tmp-${Date.now()}`, senderId: meId, body, createdAt: new Date().toISOString(), pending: true };
    setMessages((m) => [...m, temp]);
    setDraft("");
    setTimeout(() => scrollDown(), 30);
    const r = await sendMessage(otherId, body, eventId);
    if (r?.error) { toast.error(r.error); setMessages((m) => m.filter((x) => x.id !== temp.id)); setDraft(body); }
    else setMessages((m) => m.map((x) => (x.id === temp.id ? { ...x, id: r.id!, pending: false } : x)));
    setSending(false);
  }

  return (
    <>
      <div className="scroll-thin flex-1 space-y-1 overflow-y-auto py-4">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Avatar name={otherName} src={otherImage} size={64} />
            <p className="mt-3 text-[15px] font-medium">Say hello to {otherName.split(" ")[0]}</p>
            <p className="text-[13px] text-secondary">Short and specific works best. Mention something from their profile.</p>
          </div>
        )}
        {messages.map((m, i) => {
          const mine = m.senderId === meId;
          const prev = messages[i - 1];
          const grouped = prev && prev.senderId === m.senderId && new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < 3 * 60000;
          const showTime = !prev || new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() > 20 * 60000;
          return (
            <div key={m.id}>
              {showTime && <div className="my-3 text-center text-[11px] font-medium text-tertiary">{timeLabel(m.createdAt)}</div>}
              <div className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start", grouped ? "mt-0.5" : "mt-2")}>
                {!mine && <span className="w-7">{!grouped && <Avatar name={otherName} src={otherImage} size={28} />}</span>}
                <div className={cn("max-w-[78%] whitespace-pre-wrap break-words rounded-[20px] px-3.5 py-2 text-[15px] leading-snug", mine ? "bg-accent text-accent-fg" : "bg-sunken text-fg", mine ? (grouped ? "rounded-br-md" : "rounded-br-md") : grouped ? "rounded-bl-md" : "rounded-bl-md", m.pending && "opacity-60")}>
                  {m.body}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={submit} className="flex items-end gap-2 border-t border-separator pt-3">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          rows={1}
          placeholder={`Message ${otherName.split(" ")[0]}…`}
          className="input max-h-40 min-h-[44px] flex-1 resize-none rounded-[22px] py-2.5"
        />
        <button type="submit" disabled={!draft.trim() || sending} aria-label="Send" className="focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg transition active:scale-95 disabled:opacity-40"><Send size={18} /></button>
      </form>
    </>
  );
}
