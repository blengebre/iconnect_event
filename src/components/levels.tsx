import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import { XP_RULES, type Level, type Streak } from "@/lib/levels";
import { CountUp } from "@/components/reward/count-up";

/** "Lv 4" next to a name. */
export function LevelChip({ level, className }: { level: Pick<Level, "level" | "name">; className?: string }) {
  return (
    <span title={`Level ${level.level} · ${level.name}`} data-level={level.level}
      className={cn("inline-flex items-center gap-1 rounded-full bg-fg px-2 py-0.5 text-[11px] font-bold tabular-nums text-bg", className)}>
      Lv {level.level}<span className="font-semibold opacity-70 max-sm:hidden">· {level.name}</span>
    </span>
  );
}

function streakLine(s: Streak, self: boolean) {
  if (s.current === 0) return self ? "Go to an event this month to start a streak." : s.best >= 2 ? `Best streak: ${s.best} months` : "No streak yet";
  const months = `${s.current}-month streak`;
  if (!self) return months;
  return s.thisMonth ? `${months}. Keep it going next month.` : `${months}. Go to an event this month to keep it.`;
}

/** Level, progress to the next one, and the monthly streak. */
export function LevelCard({ level, streak, self, compact }: { level: Level; streak: Streak; self?: boolean; compact?: boolean }) {
  const toNext = level.next ? level.next.xp - level.xp : 0;
  const atRisk = self && streak.current > 0 && !streak.thisMonth;
  return (
    <div data-level-card className={compact ? "" : "p-5"}>
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-fg text-bg">
          <span className="text-[9px] font-bold uppercase leading-none tracking-wide opacity-70">Lv</span>
          <span className="numeral text-[22px] leading-none">{level.level}</span>
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-bold">{level.name}</div>
          <div className="text-[12px] text-secondary tabular-nums"><CountUp value={level.xp} /> XP{level.next ? ` · ${toNext.toLocaleString()} to ${level.next.name}` : " · top level"}</div>
        </div>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-separator-strong" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level.progress * 100)} aria-label="Progress to next level">
        <div className="h-full origin-left rounded-full bg-accent animate-bar" style={{ width: `${Math.round(level.progress * 100)}%` }} />
      </div>
      <div data-streak={streak.current} className={cn("mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-[13px]", streak.current ? (atRisk ? "bg-yellow-tint text-fg" : "bg-accent-tint text-fg") : "bg-sunken text-secondary")}>
        <Flame size={16} className={cn("shrink-0", streak.current ? "text-accent animate-flame" : "text-tertiary")} />
        <span className="min-w-0">{streakLine(streak, Boolean(self))}</span>
      </div>
      {self && !compact && (
        <details className="mt-3 text-[13px]">
          <summary className="cursor-pointer font-semibold text-accent">How to earn XP</summary>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-secondary">
            {XP_RULES.map((r) => <li key={r.key} className="flex justify-between gap-2"><span className="truncate">{r.label}</span><span className="font-semibold tabular-nums text-fg">+{r.xp}</span></li>)}
          </ul>
        </details>
      )}
    </div>
  );
}
