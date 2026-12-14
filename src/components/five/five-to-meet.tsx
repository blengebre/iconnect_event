import Link from "next/link";
import { ArrowRight, Check, MessageCircle, Repeat2, Sparkles } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { MetButton } from "@/components/met-button";
import { SwapButton } from "./swap-button";
import { cn, firstName } from "@/lib/utils";
import type { Five } from "@/lib/five";
import { FIVE } from "@/lib/constants";

/** Five dots: filled for each confirmed meeting. */
export function FiveDots({ met, total = FIVE, dark }: { met: number; total?: number; dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`${met} of ${total} met`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("flex h-5 w-5 items-center justify-center rounded-full border-2",
          i < met ? "border-emerald bg-emerald text-white" : dark ? "border-white/30" : "border-separator-strong")}>
          {i < met && <Check size={11} strokeWidth={3} />}
        </span>
      ))}
    </span>
  );
}

function Header({ five, eventTitle, dark = true }: { five: Five; eventTitle?: string; dark?: boolean }) {
  const total = five.picks.length;
  const done = total > 0 && five.metCount >= total;
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6", done ? "bg-emerald text-white" : dark ? "bg-ink text-white" : "")}>
      <div className="min-w-0">
        <div className={cn("eyebrow", dark || done ? "text-white/70" : "text-accent")}>{done ? "High five" : `Your ${FIVE} to meet`}</div>
        <div className="mt-1 font-display text-[22px] font-extrabold leading-tight tracking-[-0.03em] sm:text-[26px]">
          {done ? `You met all ${total} — nicely done.` : eventTitle ? `Picked for you at ${eventTitle}` : "Picked for you"}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <FiveDots met={five.metCount} total={Math.max(total, 1)} dark={dark || done} />
        <span className="text-[13px] font-semibold tabular-nums">{five.metCount} of {total} met</span>
      </div>
    </div>
  );
}

/** Full list for the event's matches and overview pages. */
export function FiveToMeet({ five, slug, eventId, eventTitle, phase }: { five: Five; slug: string; eventId: string; eventTitle?: string; phase: "upcoming" | "live" | "past" }) {
  const live = phase !== "past";
  if (five.picks.length === 0) return null;
  return (
    <section data-five className="overflow-hidden rounded-[28px] border border-separator bg-elevated shadow-sm">
      <Header five={five} eventTitle={eventTitle} />
      <ol className="divide-y divide-separator">
        {five.picks.map((p, i) => {
          const u = p.attendee.user;
          const done = p.met.state === "met";
          const subtitle = u.headline || [u.title, u.company].filter(Boolean).join(" · ");
          return (
            <li key={p.targetId} className={cn("flex gap-4 p-4 sm:p-5", done && "bg-emerald-tint/40")}>
              <span className={cn("numeral w-7 shrink-0 pt-1 text-[30px] tabular-nums", done ? "text-emerald" : "text-accent")}>{i + 1}</span>
              <Link href={`/u/${p.targetId}?event=${slug}`} className="relative shrink-0 self-start">
                <Avatar name={u.name} src={u.image} size={52} />
                {done && <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-elevated bg-emerald text-white"><Check size={11} strokeWidth={3} /></span>}
                {!done && p.attendee.checkedInAt && <span title="Checked in" className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-elevated bg-green" />}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Link href={`/u/${p.targetId}?event=${slug}`} className="truncate text-[16px] font-bold hover:underline">{u.name}</Link>
                  {p.mutual && !done && <span className="inline-flex items-center gap-1 rounded-full bg-gold-tint px-2 py-0.5 text-[11px] font-semibold text-yellow"><Repeat2 size={11} /> You&apos;re on their list too</span>}
                </div>
                {subtitle && <p className="mt-0.5 line-clamp-1 text-[14px] text-secondary">{subtitle}</p>}
                {p.match.reasons.length > 0 && (
                  <ul className="mt-2 space-y-1">
                    {p.match.reasons.slice(0, 2).map((r, j) => <li key={r} className={cn("items-start gap-1.5 text-[13px] text-secondary", j ? "hidden sm:flex" : "flex")}><Sparkles size={13} className="mt-0.5 shrink-0 text-accent" /> {r}</li>)}
                  </ul>
                )}
                {(live || phase === "past") && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {live && (phase === "live" || p.met.state !== "none") && <MetButton otherId={p.targetId} otherName={u.name} eventId={eventId} initial={p.met} refresh />}
                    {(phase === "past" || !done) && (
                      <Link href={`/messages/${p.targetId}?event=${slug}`} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-separator-strong px-4 text-[13px] font-semibold transition hover:bg-sunken">
                        <MessageCircle size={14} /> {phase === "past" ? "Follow up" : "Say hi"}
                      </Link>
                    )}
                    {live && five.canSwap && p.met.state === "none" && <SwapButton eventId={eventId} targetId={p.targetId} name={u.name} />}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {live && (
        <p className="border-t border-separator bg-sunken/60 px-5 py-3 text-[12px] text-tertiary">
          Picked for two-way fit, so they&apos;re likely to want to meet you too. Your list stays put during the event — swap anyone who isn&apos;t right.
        </p>
      )}
    </section>
  );
}

/** Small card for Home: who's on the list and how far along you are. */
export function FiveCompact({ five, slug, eventTitle, when }: { five: Five; slug: string; eventTitle: string; when: string }) {
  if (five.picks.length === 0) return null;
  const total = five.picks.length;
  const done = five.metCount >= total;
  const next = five.picks.find((p) => p.met.state !== "met");
  return (
    <Link href={`/e/${slug}/matches`} className={cn("group block rounded-[28px] p-5 text-white transition hover:-translate-y-0.5 sm:p-6", done ? "bg-emerald" : "bg-ink")}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="eyebrow text-white/70">Your {FIVE} to meet · {when}</div>
          <div className="mt-1 truncate font-display text-[22px] font-extrabold tracking-[-0.03em]">{eventTitle}</div>
        </div>
        <ArrowRight size={20} className="mt-1 shrink-0 transition group-hover:translate-x-0.5" />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {five.picks.map((p) => (
          <span key={p.targetId} className="relative">
            <Avatar name={p.attendee.user.name} src={p.attendee.user.image} size={44} className={cn(p.met.state === "met" ? "" : "opacity-90")} />
            {p.met.state === "met" && <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-ink bg-emerald"><Check size={11} strokeWidth={3} /></span>}
          </span>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <span className="font-semibold tabular-nums">{five.metCount} of {total} met</span>
        {!done && next && <span className="truncate text-white/70">Next up: {next.match.reasons[0] ?? firstName(next.attendee.user.name)}</span>}
      </div>
    </Link>
  );
}
