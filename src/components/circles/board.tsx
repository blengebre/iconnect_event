"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { GripVertical, Lock, LockOpen, MapPin, MessageCircle, Trash2, AlertTriangle, CheckCircle2, Sparkles } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { deleteCircle, moveToCircle, setLocked, updateCircle } from "@/actions/circles";
import { cn, firstName } from "@/lib/utils";

export type BoardMember = { userId: string; locked: boolean; name: string; image: string | null; subtitle: string; status: string; checkedIn: boolean };
export type BoardCircle = {
  id: string; name: string; spot: string | null; fit: number; messages: number;
  pairs: { done: number; total: number };
  best: { a: string; b: string; score: number } | null;
  members: BoardMember[];
};

/**
 * Drag a guest onto another circle to move them (they're then locked there), or use
 * the "Move to" menu, which also works with a keyboard and on phones.
 */
export function CirclesBoard({ eventId, slug, circles: initial, phase }: { eventId: string; slug: string; circles: BoardCircle[]; phase: "upcoming" | "live" | "past" }) {
  const [circles, setCircles] = useState(initial);
  // Take fresh server data after a refresh (React's "adjust state when a prop changes").
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) { setSeen(initial); setCircles(initial); }
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [, start] = useTransition();
  const router = useRouter();

  function move(userId: string, to: string) {
    const from = circles.find((c) => c.members.some((m) => m.userId === userId));
    if (!from || from.id === to) return;
    const person = from.members.find((m) => m.userId === userId)!;
    // Optimistic: show the move at once, then sync with the server.
    setCircles((cs) => cs.map((c) => c.id === from.id ? { ...c, members: c.members.filter((m) => m.userId !== userId) }
      : c.id === to ? { ...c, members: [...c.members, { ...person, locked: true }] } : c));
    start(async () => {
      const r = await moveToCircle(eventId, userId, to);
      if (r.error) { toast.error(r.error); setCircles(initial); return; }
      toast.success(`Moved ${firstName(person.name)} to ${circles.find((c) => c.id === to)?.name} and locked them there`);
      router.refresh();
    });
  }

  function lock(userId: string, locked: boolean) {
    setCircles((cs) => cs.map((c) => ({ ...c, members: c.members.map((m) => (m.userId === userId ? { ...m, locked } : m)) })));
    start(async () => { const r = await setLocked(eventId, userId, locked); if (r.error) toast.error(r.error); router.refresh(); });
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {circles.map((c) => {
        const small = c.members.length < 3;
        const stuck = phase !== "upcoming" && c.members.length >= 2 && c.pairs.done === 0;
        const full = c.pairs.total > 0 && c.pairs.done === c.pairs.total;
        return (
          <section key={c.id} data-circle={c.name}
            onDragOver={(e) => { if (e.dataTransfer.types.includes("text/plain")) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; setOver(c.id); } }}
            onDragLeave={() => setOver((o) => (o === c.id ? null : o))}
            onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain") || dragging; setOver(null); setDragging(null); if (id) move(id, c.id); }}
            className={cn("flex flex-col rounded-[24px] border bg-elevated transition", over === c.id ? "border-accent ring-2 ring-accent/30" : "border-separator", full && "border-emerald")}>
            <header className="flex items-start justify-between gap-3 border-b border-separator p-4">
              <div className="min-w-0">
                <h3 className="truncate font-display text-[20px] font-extrabold tracking-[-0.03em]">{c.name}</h3>
                <SpotEditor key={`${c.id}:${c.spot ?? ""}`} circleId={c.id} spot={c.spot} />
              </div>
              <div className="shrink-0 text-right">
                <div className="numeral text-[22px] leading-none text-accent">{c.fit}%</div>
                <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-tertiary">fit</div>
              </div>
            </header>
            <div className="flex flex-wrap items-center gap-1.5 px-4 pt-3 text-[12px]">
              <span className="rounded-full bg-sunken px-2 py-0.5 font-semibold text-secondary">{c.members.length} {c.members.length === 1 ? "person" : "people"}</span>
              <span className="rounded-full bg-sunken px-2 py-0.5 font-semibold text-secondary">{c.pairs.done}/{c.pairs.total} pairs met</span>
              {full && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-tint px-2 py-0.5 font-semibold text-emerald"><CheckCircle2 size={12} /> Full circle</span>}
              {stuck && <span className="inline-flex items-center gap-1 rounded-full bg-red-tint px-2 py-0.5 font-semibold text-red"><AlertTriangle size={12} /> No meetings yet</span>}
              {small && c.members.length > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-yellow-tint px-2 py-0.5 font-semibold text-yellow">Small circle</span>}
            </div>
            <ul className="flex-1 space-y-1 p-2">
              {c.members.map((m) => (
                <li key={m.userId} draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", m.userId);
                    e.dataTransfer.effectAllowed = "move";
                    // Restyle after the browser has taken its drag image; changing it now can cancel the drag.
                    setTimeout(() => setDragging(m.userId), 0);
                  }}
                  onDragEnd={() => { setDragging(null); setOver(null); }}
                  className={cn("group flex items-center gap-2.5 rounded-[14px] p-2 hover:bg-sunken", dragging === m.userId && "opacity-40")}>
                  <GripVertical size={14} className="shrink-0 cursor-grab text-tertiary" aria-hidden />
                  <span className="relative shrink-0">
                    <Avatar name={m.name} src={m.image} size={34} />
                    {m.checkedIn && <span title="Checked in" className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-elevated bg-green" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/u/${m.userId}?event=${slug}`} className="block truncate text-[14px] font-semibold hover:underline">{m.name}</Link>
                    <div className="truncate text-[12px] text-secondary">{m.subtitle}</div>
                  </div>
                  <button type="button" onClick={() => lock(m.userId, !m.locked)} aria-label={m.locked ? `Unlock ${m.name}` : `Lock ${m.name} in ${c.name}`}
                    title={m.locked ? "Locked here — remaking circles won't move them" : "Lock here"}
                    className={cn("rounded-full p-1.5 transition", m.locked ? "text-accent" : "text-tertiary opacity-60 hover:opacity-100 group-hover:opacity-100")}>
                    {m.locked ? <Lock size={14} /> : <LockOpen size={14} />}
                  </button>
                  <label className="sr-only" htmlFor={`mv-${m.userId}`}>Move {m.name} to</label>
                  <select id={`mv-${m.userId}`} value={c.id} onChange={(e) => move(m.userId, e.target.value)}
                    className="h-7 w-[84px] shrink-0 rounded-full border-0 bg-sunken px-2 text-[12px] font-semibold text-secondary outline-none">
                    {circles.map((o) => <option key={o.id} value={o.id}>{o.id === c.id ? "Move to…" : o.name}</option>)}
                  </select>
                </li>
              ))}
              {c.members.length === 0 && <li className="rounded-[14px] border-2 border-dashed border-separator p-6 text-center text-[13px] text-tertiary">Drag people here</li>}
            </ul>
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-separator px-4 py-3 text-[12px] text-secondary">
              {c.best ? <span className="inline-flex min-w-0 items-center gap-1.5"><Sparkles size={13} className="shrink-0 text-accent" /><span className="truncate">Strongest pair: {firstName(c.best.a)} & {firstName(c.best.b)} ({c.best.score}%)</span></span> : <span />}
              <span className="flex items-center gap-3">
                <Link href={`/e/${slug}/circle?c=${c.id}`} className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"><MessageCircle size={13} /> Chat{c.messages ? ` (${c.messages})` : ""}</Link>
                {c.members.length === 0 && (
                  <button type="button" className="inline-flex items-center gap-1 font-semibold text-red hover:underline" onClick={() => start(async () => { const r = await deleteCircle(c.id); if (r.error) toast.error(r.error); router.refresh(); })}><Trash2 size={13} /> Remove</button>
                )}
              </span>
            </footer>
          </section>
        );
      })}
    </div>
  );
}

function SpotEditor({ circleId, spot }: { circleId: string; spot: string | null }) {
  const [value, setValue] = useState(spot ?? "");
  const [, start] = useTransition();
  const save = () => {
    if (value.trim() === (spot ?? "")) return;
    start(async () => { const r = await updateCircle(circleId, { spot: value }); if (r.error) toast.error(r.error); else toast.success("Meeting place saved"); });
  };
  return (
    <label className="mt-0.5 flex items-center gap-1 text-[13px] text-secondary">
      <MapPin size={13} className="shrink-0" />
      <span className="sr-only">Meeting place</span>
      <input value={value} onChange={(e) => setValue(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
        placeholder="Add a place, e.g. Table 4" maxLength={60}
        className="w-full min-w-0 rounded-md border-0 bg-transparent px-1 py-0.5 outline-none hover:bg-sunken focus:bg-sunken" />
    </label>
  );
}
