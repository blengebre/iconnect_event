"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, X, PartyPopper } from "lucide-react";
import { submitOutcome, dismissOutcome, answerMeetup } from "@/actions/network";
import { OUTCOMES } from "@/lib/constants";
import { cn, firstName } from "@/lib/utils";
import { KudosPicker } from "@/components/met-button";

/** "Did you get what you came for?" — Yes / Partly / No, plus an optional line. */
export function OutcomePrompt({ eventId, eventTitle, goal, initial, dismissible = true }: { eventId: string; eventTitle: string; goal?: string | null; initial?: { outcome: string | null; note: string | null }; dismissible?: boolean }) {
  const [pick, setPick] = useState<string | null>(initial?.outcome && initial.outcome !== "SKIPPED" ? initial.outcome : null);
  const [note, setNote] = useState(initial?.note ?? "");
  const [done, setDone] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [pending, start] = useTransition();
  if (hidden) return null;
  if (done) {
    return (
      <div className="flex items-center gap-3 rounded-[28px] bg-emerald p-5 text-white">
        <PartyPopper size={22} />
        <div className="text-[15px] font-semibold">{pick === "YES" ? "Brilliant — that counts toward your Goal Getter badge." : "Thanks — the host will use this to make the next one better."}</div>
      </div>
    );
  }
  return (
    <div className="rounded-[28px] bg-ink p-5 text-white">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="eyebrow text-gold">After {eventTitle}</div>
          <div className="mt-1 text-[20px] font-extrabold tracking-[-0.02em]">Did you get what you came for?</div>
          {goal && <div className="mt-1 text-[13px] text-white/70">You said: &ldquo;{goal}&rdquo;</div>}
        </div>
        {dismissible && <button type="button" aria-label="Not now" onClick={() => start(async () => { await dismissOutcome(eventId); setHidden(true); })} className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"><X size={18} /></button>}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {OUTCOMES.map((o) => (
          <button key={o.id} type="button" onClick={() => setPick(o.id)} aria-pressed={pick === o.id}
            className={cn("rounded-2xl px-3 py-3 text-left transition", pick === o.id ? (o.id === "YES" ? "bg-emerald" : o.id === "PARTLY" ? "bg-gold text-ink" : "bg-accent") : "bg-white/10 hover:bg-white/15")}>
            <div className="text-[16px] font-bold">{o.label}</div>
            <div className="text-[12px] opacity-75">{o.hint}</div>
          </button>
        ))}
      </div>
      {pick && (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 280))} placeholder={pick === "YES" ? "What happened? (optional)" : "What was missing? (optional)"}
            className="h-11 flex-1 rounded-2xl border-0 bg-white/10 px-4 text-[14px] text-white placeholder:text-white/50 focus:outline-none" aria-label="Optional note" />
          <button type="button" disabled={pending} onClick={() => start(async () => { const r = await submitOutcome(eventId, pick, note); if (r.error) toast.error(r.error); else setDone(true); })}
            className="h-11 rounded-full bg-white px-5 text-[14px] font-bold text-ink disabled:opacity-60">Send</button>
        </div>
      )}
    </div>
  );
}

/** After an accepted meetup's time: "Did you meet?" */
export function MeetupFollowup({ meetupId, name, spot }: { meetupId: string; name: string; spot: string }) {
  const [state, setState] = useState<"ask" | "yes" | "no" | "met">("ask");
  const [pending, start] = useTransition();
  const o = firstName(name);
  if (state === "no") return <span className="text-[13px] text-tertiary">Got it — no worries.</span>;
  if (state === "yes" || state === "met") return <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-emerald"><Check size={14} /> {state === "met" ? `Confirmed — you met ${o}` : `Waiting for ${o} to confirm`}</span>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="text-[13px] font-semibold">Did you meet {o} at {spot}?</span>
      <button type="button" disabled={pending} onClick={() => start(async () => { const r = await answerMeetup(meetupId, true); if (r.error) toast.error(r.error); else setState(r.status === "CONFIRMED" ? "met" : "yes"); })}
        className="rounded-full bg-gold px-3 py-1 text-[13px] font-bold text-ink">Yes</button>
      <button type="button" disabled={pending} onClick={() => start(async () => { await answerMeetup(meetupId, false); setState("no"); })}
        className="rounded-full bg-sunken px-3 py-1 text-[13px] font-semibold text-secondary">No</button>
    </span>
  );
}

export { KudosPicker };
