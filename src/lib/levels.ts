/**
 * Levels and streaks: a reason to come back. Pure, so client components can use it too.
 *
 * XP adds up everything a person does across events. Levels are named steps on that scale.
 * The streak counts calendar months in a row (Addis Ababa time) with at least one event attended.
 */

export const LEVELS = [
  { level: 1, name: "Newcomer", xp: 0 },
  { level: 2, name: "Regular", xp: 100 },
  { level: 3, name: "Connector", xp: 250 },
  { level: 4, name: "Networker", xp: 500 },
  { level: 5, name: "Community builder", xp: 900 },
  { level: 6, name: "Super connector", xp: 1500 },
  { level: 7, name: "Legend", xp: 2500 },
] as const;

/** What each thing is worth. Shown to people on their profile, so keep it simple. */
export const XP_RULES = [
  { key: "eventsAttended", label: "Event attended", xp: 40 },
  { key: "checkins", label: "Checked in", xp: 10 },
  { key: "meetings", label: "Person met", xp: 10 },
  { key: "fullCircles", label: "Full circle", xp: 25 },
  { key: "highFives", label: "All 5 to meet met", xp: 20 },
  { key: "goalsReached", label: "Event goal reached", xp: 15 },
  { key: "kudosReceived", label: "Kudos received", xp: 5 },
  { key: "helps", label: "Offered help", xp: 5 },
  { key: "kudosGiven", label: "Kudos given", xp: 2 },
  { key: "eventsHosted", label: "Event hosted", xp: 50 },
] as const;

export type XpInput = Record<(typeof XP_RULES)[number]["key"], number>;

export function xpFor(s: XpInput) {
  return XP_RULES.reduce((sum, r) => sum + (s[r.key] ?? 0) * r.xp, 0);
}

export type Level = { level: number; name: string; xp: number; floor: number; next: { level: number; name: string; xp: number } | null; progress: number };

export function levelFor(xp: number): Level {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  const cur = LEVELS[i], next = LEVELS[i + 1] ?? null;
  return {
    level: cur.level, name: cur.name, xp, floor: cur.xp,
    next: next ? { level: next.level, name: next.name, xp: next.xp } : null,
    progress: next ? (xp - cur.xp) / (next.xp - cur.xp) : 1,
  };
}

const EAT = 3 * 3600e3;
/** "2026-12" for a date, in Addis Ababa time. */
export function monthKey(d: Date) {
  const t = new Date(d.getTime() + EAT);
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`;
}
function prevMonth(key: string) {
  const [y, m] = key.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

export type Streak = {
  /** Months in a row, ending this month (or last month, if this month has no event yet). */
  current: number;
  best: number;
  /** Whether this month already counts. If not, the streak is at risk. */
  thisMonth: boolean;
};

export function monthStreak(dates: Date[], now = new Date()): Streak {
  const months = new Set(dates.filter((d) => d <= now).map(monthKey));
  const thisKey = monthKey(now);
  const thisMonth = months.has(thisKey);
  let current = 0;
  for (let k = thisMonth ? thisKey : prevMonth(thisKey); months.has(k); k = prevMonth(k)) current++;
  let best = 0;
  for (const k of months) {
    if (months.has(prevMonth(k))) continue; // only start counting at the first month of a run
    let run = 0;
    for (let [y, m] = k.split("-").map(Number); months.has(`${y}-${String(m).padStart(2, "0")}`); m === 12 ? (y++, m = 1) : m++) run++;
    best = Math.max(best, run);
  }
  return { current, best: Math.max(best, current), thisMonth };
}
