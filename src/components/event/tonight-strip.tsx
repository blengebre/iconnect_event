"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { confettiBurst } from "@/components/reward/confetti";

export type TonightItem = {
  id: string;
  label: string;
  done: boolean;
  xp: number;
  href: string;
  progress?: [number, number];
};

/**
 * A compact, dismissible day-of checklist for a guest: 2-3 prompts with honest
 * done-states derived from what the page already loaded. One guiding layer, not
 * a new currency — each item maps to XP the app already awards.
 */
export function TonightStrip({ eventId, items }: { eventId: string; items: TonightItem[] }) {
  const [hidden, setHidden] = useState(true); // assume hidden until storage is read, to avoid a flash
  const doneCount = items.filter((i) => i.done).length;
  const allDone = doneCount === items.length;

  useEffect(() => {
    try {
      setHidden(localStorage.getItem(`iconnect:tonight:${eventId}`) === "1");
      const celKey = `iconnect:tonight-done:${eventId}`;
      if (allDone && localStorage.getItem(celKey) !== "1") {
        localStorage.setItem(celKey, "1");
        confettiBurst();
      }
    } catch {
      setHidden(false);
    }
  }, [eventId, allDone]);

  if (hidden) return null;

  const dismiss = () => {
    try { localStorage.setItem(`iconnect:tonight:${eventId}`, "1"); } catch { /* ignore */ }
    setHidden(true);
  };

  return (
    <section className="animate-fade-up rounded-[24px] border border-separator bg-elevated p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[15px] font-bold">
          <Sparkles size={16} className="text-gold" /> {allDone ? "You crushed it tonight" : "Make tonight count"}
        </h2>
        <div className="flex items-center gap-2">
          <span className="tabular-nums text-[12px] font-semibold text-secondary">{doneCount}/{items.length}</span>
          <button onClick={dismiss} aria-label="Hide checklist" className="rounded-full p-1 text-tertiary transition-colors hover:bg-sunken hover:text-fg"><X size={15} /></button>
        </div>
      </div>
      <ul className="grid gap-2 sm:grid-cols-3">
        {items.map((it) => (
          <li key={it.id}>
            <Link href={it.href} className={cn("flex h-full items-center gap-2.5 rounded-2xl border p-3 transition-colors", it.done ? "border-emerald/30 bg-emerald-tint" : "border-separator bg-sunken hover:border-accent/40")}>
              <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2", it.done ? "animate-pop border-emerald bg-emerald text-white" : "border-separator-strong")}>
                {it.done && <Check size={14} strokeWidth={3} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold">{it.label}</span>
                <span className="block text-[11px] text-secondary">{it.done ? "Done" : it.progress ? `${it.progress[0]}/${it.progress[1]} · +${it.xp} XP` : `+${it.xp} XP`}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
