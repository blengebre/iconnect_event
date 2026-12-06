import Link from "next/link";
import { Target, PartyPopper } from "lucide-react";
import { cn } from "@/lib/utils";

export function GoalRing({ value, target, size = 76, stroke = 8, className }: { value: number; target: number; size?: number; stroke?: number; className?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = target ? Math.min(1, value / target) : 0;
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={pct >= 1 ? "var(--emerald)" : "var(--gold)"} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - pct)} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      <span className="numeral absolute text-[20px] leading-none tabular-nums">{value}<span className="text-[12px] opacity-60">/{target}</span></span>
    </span>
  );
}

/** Personal goal tracker for one event: confirmed meetings vs the target set at join. */
export function GoalTracker({ slug, met, target, intent, live, pending }: { slug: string; met: number; target: number | null; intent?: string | null; live?: boolean; pending?: number }) {
  if (!target) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[28px] bg-ink p-5 text-white">
        <div className="flex items-center gap-3"><Target size={22} className="text-gold" /><div><div className="text-[16px] font-bold">Set a goal for this event</div><div className="text-[13px] text-white/70">Pick how many people you want to meet — we&apos;ll track it as you go.</div></div></div>
        <Link href={`/e/${slug}/join?edit=1`} className="rounded-full bg-gold px-4 py-2 text-[13px] font-bold text-ink">Set my goal</Link>
      </div>
    );
  }
  const done = met >= target;
  return (
    <div className={cn("flex flex-wrap items-center gap-5 rounded-[28px] p-5 text-white", done ? "bg-emerald" : "bg-ink")}>
      <GoalRing value={met} target={target} className={done ? "text-white" : "text-gold"} />
      <div className="min-w-0 flex-1">
        <div className="eyebrow text-white/70">{done ? "Goal reached" : "Your goal"}</div>
        <div className="mt-0.5 text-[19px] font-extrabold leading-tight tracking-[-0.02em]">
          {done ? <span className="inline-flex items-center gap-2"><PartyPopper size={20} /> You met {met} people — goal smashed.</span> : `Meet ${target} people${intent ? "" : " worth following up with"}`}
        </div>
        {intent && !done && <div className="mt-1 line-clamp-1 text-[13px] text-white/75">&ldquo;{intent}&rdquo;</div>}
        <div className="mt-1.5 text-[12px] text-white/60">
          {done ? "Keep going — every confirmed meeting raises your giver score." : `${target - met} to go. Tap “I met them” on someone's profile — they confirm with one tap.`}
          {pending ? ` · ${pending} waiting to confirm` : ""}
        </div>
      </div>
      {live !== false && <Link href={`/e/${slug}/matches`} className="rounded-full bg-white px-4 py-2 text-[13px] font-bold text-ink">Who to meet next</Link>}
    </div>
  );
}
