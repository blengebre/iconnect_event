import Link from "next/link";
import { ArrowRight, Check, MapPin, MessageCircle, Sparkles } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { cn, firstName, relativeTime, truncate } from "@/lib/utils";
import type { MyCircle } from "@/lib/circles";
import { RoundClock } from "./round-clock";

/** One dot per circle-mate, filled when you've met them. */
export function CircleDots({ met, total, dark }: { met: number; total: number; dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`${met} of ${total} met`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("flex h-5 w-5 items-center justify-center rounded-full border-2", i < met ? "border-white bg-white text-accent" : dark ? "border-white/40" : "border-separator-strong")}>
          {i < met && <Check size={11} strokeWidth={3} />}
        </span>
      ))}
    </span>
  );
}

export function CircleHeader({ mine, title }: { mine: MyCircle; title?: string }) {
  const total = mine.mates.length;
  const youDone = total > 0 && mine.metCount >= total;
  return (
    <div className={cn("p-5 text-white sm:p-6", mine.complete || youDone ? "bg-emerald" : "bg-accent")}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="eyebrow flex flex-wrap items-center gap-x-2 gap-y-1 text-white/75">
            <span>{mine.complete ? "Full circle" : title ?? "Your circle"}{mine.round > 1 ? ` · Round ${mine.round}` : ""}</span>
            <RoundClock endsAt={mine.endsAt?.toISOString() ?? null} className="rounded-full bg-white/20 px-2 py-0.5 text-white" />
          </div>
          <div className="mt-1 font-display text-[26px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[30px]">{mine.circle.name}</div>
          {mine.circle.spot && <div className="mt-1 inline-flex items-center gap-1.5 text-[14px] text-white/90"><MapPin size={14} /> Meet at {mine.circle.spot}</div>}
        </div>
        <div className="text-right">
          <CircleDots met={mine.metCount} total={Math.max(total, 1)} dark />
          <div className="mt-1.5 text-[13px] font-semibold tabular-nums">You&apos;ve met {mine.metCount} of {total}</div>
        </div>
      </div>
      <p className="mt-4 text-[14px] text-white/85">
        {mine.complete ? "Everyone in your circle has met everyone else. That's a Full Circle badge for each of you."
          : youDone ? `You've met everyone. ${mine.pairs.total - mine.pairs.done} more ${mine.pairs.total - mine.pairs.done === 1 ? "pair" : "pairs"} in your circle to go for a Full Circle.`
            : `Circle goal: everyone meets everyone — ${mine.pairs.done} of ${mine.pairs.total} pairs so far. Matched for you: ${mine.fit}% fit.`}
      </p>
    </div>
  );
}

/** Card on the event page: who's in your circle and a way into the circle page and chat. */
export function YourCircleCard({ mine, slug, children }: { mine: MyCircle; slug: string; children?: React.ReactNode }) {
  return (
    <section data-circle-card className="overflow-hidden rounded-[28px] border border-separator bg-elevated shadow-sm">
      <CircleHeader mine={mine} />
      <ul className="grid gap-px bg-separator sm:grid-cols-2">
        {mine.mates.map((m) => {
          const u = m.attendee.user;
          const done = m.met.state === "met";
          return (
            <li key={m.attendee.userId} className="flex items-start gap-3 bg-elevated p-4">
              <Link href={`/u/${m.attendee.userId}?event=${slug}`} className="relative shrink-0">
                <Avatar name={u.name} src={u.image} size={44} />
                {done && <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-elevated bg-emerald text-white"><Check size={11} strokeWidth={3} /></span>}
              </Link>
              <div className="min-w-0">
                <Link href={`/u/${m.attendee.userId}?event=${slug}`} className="block truncate text-[15px] font-bold hover:underline">{u.name}</Link>
                {m.match.reasons[0] && <p className="mt-0.5 line-clamp-2 flex items-start gap-1.5 text-[13px] text-secondary"><Sparkles size={13} className="mt-0.5 shrink-0 text-accent" /> {m.match.reasons[0]}</p>}
              </div>
            </li>
          );
        })}
      </ul>
      <Link href={`/e/${slug}/circle`} className="flex items-center gap-3 border-t border-separator px-5 py-4 transition hover:bg-sunken">
        <MessageCircle size={18} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1 text-[14px]">
          {mine.last ? <><b className="font-semibold">{firstName(mine.last.sender)}:</b> <span className="text-secondary">{truncate(mine.last.body, 70)}</span> <span className="text-tertiary">· {relativeTime(mine.last.at)}</span></>
            : <span className="font-semibold">Say hello to your circle</span>}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold text-accent">Open circle <ArrowRight size={14} /></span>
      </Link>
      {children}
    </section>
  );
}
