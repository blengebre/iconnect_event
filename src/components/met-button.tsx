"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Handshake, Check, Hourglass, X } from "lucide-react";
import { markMet, respondMeeting, giveKudos } from "@/actions/network";
import { KUDOS } from "@/lib/constants";
import { cn, firstName } from "@/lib/utils";
import type { MetState } from "@/lib/meetings";

/** "I met them" → other person confirms with one tap → kudos. */
export function MetButton({ otherId, otherName, eventId, initial, size = "sm", refresh }: { otherId: string; otherName: string; eventId: string; initial: MetState; size?: "sm" | "md"; refresh?: boolean }) {
  const [st, setSt0] = useState(initial);
  const router = useRouter();
  // `refresh` re-renders the server parts of the page (progress counters) after a change.
  const setSt = (next: MetState) => { setSt0(next); if (refresh && next.state !== st.state) router.refresh(); };
  const [pending, start] = useTransition();
  const o = firstName(otherName);
  const base = cn("inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition active:scale-[0.98] disabled:opacity-60", size === "sm" ? "h-9 px-4 text-[13px]" : "h-11 px-5 text-[15px]");

  if (st.state === "none") {
    return (
      <button type="button" disabled={pending} className={cn(base, "bg-gold text-ink hover:brightness-95")}
        onClick={() => start(async () => {
          const r = await markMet(otherId, eventId);
          if (r.error) return void toast.error(r.error);
          if (r.status === "CONFIRMED") { setSt({ ...st, state: "met" }); toast.success(`Confirmed — you met ${o}!`); }
          else { setSt({ ...st, state: "waiting" }); toast.success(`Nice! ${o} gets a one-tap confirm.`); }
        })}><Handshake size={15} /> I met {o}</button>
    );
  }
  if (st.state === "waiting") return <span className={cn(base, "bg-sunken text-secondary")}><Hourglass size={14} /> Waiting for {o}</span>;
  if (st.state === "confirm" && st.meetingId) {
    const id = st.meetingId;
    return (
      <span className="inline-flex flex-wrap items-center gap-2">
        <button type="button" disabled={pending} className={cn(base, "bg-gold text-ink")} onClick={() => start(async () => { const r = await respondMeeting(id, true); if (r.error) toast.error(r.error); else { setSt({ ...st, state: "met" }); toast.success(`Confirmed — you met ${o}!`); } })}>
          <Check size={15} /> Yes, we met
        </button>
        <button type="button" disabled={pending} aria-label="We didn't meet" className={cn(base, "w-9 !px-0 bg-sunken text-secondary")} onClick={() => start(async () => { await respondMeeting(id, false); setSt({ ...st, state: "none", meetingId: null }); })}><X size={15} /></button>
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className={cn(base, "bg-emerald-tint text-emerald")}><Check size={15} /> You met</span>
      {st.meetingId && <KudosPicker meetingId={st.meetingId} name={o} given={st.kudos} onGive={(k) => setSt({ ...st, kudos: k })} />}
    </span>
  );
}

export function KudosPicker({ meetingId, name, given, onGive }: { meetingId: string; name: string; given: string | null; onGive?: (k: string) => void }) {
  const [cur, setCur] = useState(given);
  const [pending, start] = useTransition();
  return (
    <span className="inline-flex items-center gap-1" role="group" aria-label={`Give ${name} kudos`}>
      {!cur && <span className="mr-1 text-[12px] text-tertiary">Kudos:</span>}
      {KUDOS.map((k) => (
        <button key={k.id} type="button" disabled={pending} title={k.label} aria-pressed={cur === k.id}
          onClick={() => start(async () => { const r = await giveKudos(meetingId, k.id); if (r.error) return void toast.error(r.error); setCur(k.id); onGive?.(k.id); toast.success(`${k.emoji} ${k.label} — sent to ${name}`); })}
          className={cn("flex h-8 items-center justify-center rounded-full text-[15px] transition hover:scale-110", cur === k.id ? "bg-gold-tint px-2.5 ring-2 ring-gold" : cur ? "w-8 opacity-35" : "w-8 bg-sunken")}>
          {k.emoji}{cur === k.id && <span className="ml-1 text-[12px] font-semibold">{k.label}</span>}
        </button>
      ))}
    </span>
  );
}
