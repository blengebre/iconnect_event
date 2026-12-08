"use client";
import { useEffect } from "react";
import { toast } from "sonner";
import { confettiBurst } from "@/components/reward/confetti";

type Badge = { id: string; label: string; emoji: string };

/**
 * Celebrates progress the moment a page re-renders with new numbers. XP and
 * badges are derived server-side, so there's no "earn" event to hook — instead
 * we diff the current snapshot against the last one saved in localStorage and
 * fire a toast (plus confetti) for level-ups and newly earned badges.
 * Renders nothing. Never celebrates on the first-ever load.
 */
export function RewardWatcher({ userId, xp, level, levelName, badges }: {
  userId: string;
  xp: number;
  level: number;
  levelName: string;
  badges: Badge[];
}) {
  const ids = badges.map((b) => b.id).join(",");

  useEffect(() => {
    const key = `iconnect:rewards:${userId}`;
    const current = { xp, level, badges: badges.map((b) => b.id) };
    let prev: typeof current | null = null;
    try {
      const raw = localStorage.getItem(key);
      if (raw) prev = JSON.parse(raw);
    } catch { /* ignore */ }

    // Save immediately so a repeat run (e.g. React strict mode) sees no delta.
    try { localStorage.setItem(key, JSON.stringify(current)); } catch { /* ignore */ }
    if (!prev) return;

    const newBadges = badges.filter((b) => !prev!.badges.includes(b.id));
    const leveledUp = level > prev.level;
    const gain = xp - prev.xp;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let delay = 0;
    const at = (fn: () => void) => { timers.push(setTimeout(fn, delay)); delay += 550; };

    if (leveledUp) {
      at(() => {
        confettiBurst();
        toast.custom(() => (
          <div className="flex items-center gap-3 rounded-xl border border-separator bg-elevated px-4 py-3 shadow-lg">
            <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-2xl bg-fg text-bg">
              <span className="text-[8px] font-bold uppercase leading-none opacity-70">Lv</span>
              <span className="numeral text-[20px] leading-none">{level}</span>
            </span>
            <div><div className="text-[14px] font-bold">Level up!</div><div className="text-[13px] text-secondary">You reached {levelName}</div></div>
          </div>
        ), { duration: 6000 });
      });
    } else if (gain > 0) {
      at(() => toast.success(`+${gain.toLocaleString()} XP`, { description: `${levelName} · Lv ${level}` }));
    }

    newBadges.slice(0, 3).forEach((b) => at(() => {
      confettiBurst();
      toast.custom(() => (
        <div className="flex items-center gap-3 rounded-xl border border-separator bg-elevated px-4 py-3 shadow-lg">
          <span className="text-[26px] leading-none">{b.emoji}</span>
          <div><div className="text-[14px] font-bold">Badge unlocked</div><div className="text-[13px] text-secondary">{b.label}</div></div>
        </div>
      ), { duration: 6000 });
    }));

    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, xp, level, levelName, ids]);

  return null;
}
