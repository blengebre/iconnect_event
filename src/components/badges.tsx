import { cn } from "@/lib/utils";
import type { BADGES } from "@/lib/gamification";

type B = (typeof BADGES)[number] & { earned: boolean; progress: [number, number] };

const tones: Record<string, string> = {
  accent: "bg-accent text-white", gold: "bg-gold text-ink", emerald: "bg-emerald text-white", ink: "bg-fg text-bg", blue: "bg-blue text-white", purple: "bg-purple text-white",
};

export function BadgeShelf({ badges, showLocked = true }: { badges: B[]; showLocked?: boolean }) {
  const list = showLocked ? badges : badges.filter((b) => b.earned);
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {list.map((b) => (
        <li key={b.id} title={b.hint} className={cn("rounded-2xl p-3", b.earned ? tones[b.tone] : "bg-sunken text-secondary")}>
          <div className={cn("text-[22px] leading-none", !b.earned && "grayscale opacity-50")}>{b.emoji}</div>
          <div className="mt-1.5 text-[13px] font-bold leading-tight">{b.label}</div>
          {b.earned ? <div className="mt-0.5 text-[11px] opacity-80">{b.hint}</div> : (
            <div className="mt-1.5">
              <div className="h-1 overflow-hidden rounded-full bg-separator-strong"><div className="h-full rounded-full bg-fg/60" style={{ width: `${(b.progress[0] / b.progress[1]) * 100}%` }} /></div>
              <div className="mt-1 text-[11px] text-tertiary">{b.progress[0]}/{b.progress[1]} · {b.hint}</div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

export function StrengthMeter({ score, label, missing }: { score: number; label: string; missing: Array<{ id: string; label: string }> }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[14px] font-bold">Profile strength</span>
        <span className="text-[13px] text-secondary"><span className="numeral text-[18px] text-fg">{score}%</span> · {label}</span>
      </div>
      <div className="mt-2 flex gap-1">
        {Array.from({ length: 10 }).map((_, i) => <span key={i} className={cn("h-2 flex-1 rounded-full", i < Math.round(score / 10) ? (score >= 90 ? "bg-emerald" : "bg-accent") : "bg-separator-strong")} />)}
      </div>
      {missing.length > 0 && <p className="mt-2 text-[12px] text-tertiary">Next: {missing.slice(0, 2).map((m) => m.label.toLowerCase()).join(", ")}.</p>}
    </div>
  );
}
