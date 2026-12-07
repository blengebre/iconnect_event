import Link from "next/link";
import { ArrowRight, Check, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { FULL_CIRCLE_BONUS, POINTS_PER_MEETING, type Challenge } from "@/lib/challenge-defs";
import type { Player } from "@/lib/challenges";

type CircleRank = { name: string; rank: number; of: number };

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** Your points, your place in the room and the room challenges, ticked off as you do them. */
export function ChallengesCard({ player, challenges, players, circle }: { player: Player; challenges: Challenge[]; players: number; circle: CircleRank | null }) {
  const left = challenges.filter((c) => !player.done.includes(c.id));
  const ordered = [...challenges].sort((a, b) => Number(player.done.includes(a.id)) - Number(player.done.includes(b.id)));
  return (
    <section data-challenges className="overflow-hidden rounded-[28px] border border-separator bg-elevated shadow-sm">
      <header className="flex items-start justify-between gap-4 border-b border-separator p-5">
        <div>
          <div className="eyebrow flex items-center gap-1.5 text-accent"><Trophy size={13} /> Room challenges</div>
          <p className="mt-1 text-[14px] text-secondary">
            {left.length ? `${left.length} to go. ` : "All done — nice work. "}
            +{POINTS_PER_MEETING} for every person you meet.
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="numeral text-[32px] leading-none text-accent">{player.score}</div>
          <div className="mt-1 text-[12px] font-semibold text-secondary">points · {ordinal(player.rank)} of {players}</div>
        </div>
      </header>
      <ul className="divide-y divide-separator">
        {ordered.map((c) => {
          const done = player.done.includes(c.id);
          return (
            <li key={c.id} data-challenge={c.id} data-done={done || undefined} className="flex items-center gap-3 px-5 py-3">
              <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2", done ? "border-emerald bg-emerald text-white" : "border-separator-strong")}>
                {done && <Check size={13} strokeWidth={3} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className={cn("text-[14px] font-semibold", done && "text-secondary line-through decoration-1")}>{c.label}</div>
                {!done && <div className="text-[12px] text-tertiary">{c.hint}</div>}
              </div>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[12px] font-bold tabular-nums", done ? "bg-emerald-tint text-emerald" : "bg-sunken text-secondary")}>+{c.points}</span>
            </li>
          );
        })}
      </ul>
      {circle && (
        <footer className="border-t border-separator bg-sunken/60 px-5 py-3 text-[13px] text-secondary">
          <b className="font-semibold text-fg">{circle.name}</b> is {ordinal(circle.rank)} of {circle.of} circles. Your circle scores the average of its people, +{FULL_CIRCLE_BONUS} when everyone has met everyone.
        </footer>
      )}
    </section>
  );
}

/** One line for the event page: your points and place, linking to the circle page. */
export function ScoreStrip({ slug, player, players, circle }: { slug: string; player: Player; players: number; circle: CircleRank | null }) {
  return (
    <Link href={`/e/${slug}/circle#challenges`} data-score-strip className="flex items-center gap-3 border-t border-separator px-5 py-3 text-[14px] transition hover:bg-sunken">
      <Trophy size={17} className="shrink-0 text-accent" />
      <span className="min-w-0 flex-1 truncate">
        <b className="font-semibold tabular-nums">{player.score} points</b>
        <span className="text-secondary"> · {ordinal(player.rank)} of {players}{circle ? ` · ${circle.name} is ${ordinal(circle.rank)} of ${circle.of}` : ""}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-accent">Challenges <ArrowRight size={14} /></span>
    </Link>
  );
}
