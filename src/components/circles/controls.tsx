"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Power, Shuffle, Timer, UserPlus, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addCircle, remakeCircles, seatNewGuests, setChallenge, setCircles, setRoundTimer, startRound } from "@/actions/circles";
import { RoundClock } from "./round-clock";
import { CIRCLE_SIZES } from "@/lib/circle-groups";
import { cn } from "@/lib/utils";

function SizePicker({ value, onChange, disabled }: { value: number; onChange: (n: number) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label="People per circle" className="inline-flex rounded-full bg-sunken p-1">
      {CIRCLE_SIZES.map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} disabled={disabled} onClick={() => onChange(n)}
          className={cn("h-8 min-w-10 rounded-full px-3 text-[13px] font-semibold transition", value === n ? "bg-fg text-bg" : "text-secondary hover:text-fg")}>{n}</button>
      ))}
    </div>
  );
}

/** Shown while circles are off: pick a size and turn them on (which makes them). */
export function CirclesSwitch({ eventId, size: initial, guests }: { eventId: string; size: number; guests: number }) {
  const [size, setSize] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  const count = guests ? Math.max(1, Math.ceil(guests / size)) : 0;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="text-[14px] font-medium text-secondary">People per circle</span>
      <SizePicker value={size} onChange={setSize} disabled={pending} />
      <Button loading={pending} onClick={() => start(async () => {
        const r = await setCircles(eventId, true, size);
        if (r.error) return void toast.error(r.error);
        toast.success(r.made ? `Circles are on — made ${r.made} circles` : "Circles are on");
        router.refresh();
      })}><Power size={16} /> Turn on circles</Button>
      {guests > 0 && <span className="text-[13px] text-tertiary">{guests} guests → about {count} {count === 1 ? "circle" : "circles"}</span>}
    </div>
  );
}

/** Shown while circles are on. */
export function CirclesControls({ eventId, size: initial, unplaced }: { eventId: string; size: number; unplaced: number }) {
  const [size, setSize] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<{ error?: string } & Record<string, unknown>>, ok: (r: Record<string, unknown>) => string) => start(async () => {
    const r = await fn();
    if (r.error) return void toast.error(r.error);
    toast.success(ok(r));
    router.refresh();
  });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SizePicker value={size} disabled={pending} onChange={(n) => { setSize(n); run(() => setCircles(eventId, true, n), () => `Circles of ${n}. Remake them to regroup.`); }} />
      <Button variant="outline" size="sm" loading={pending} onClick={() => {
        if (!confirm("Regroup everyone who isn't locked? Circles keep their names, places and chats.")) return;
        run(() => remakeCircles(eventId), (r) => `Remade ${r.made} circles`);
      }}><Shuffle size={14} /> Remake circles</Button>
      {unplaced > 0 && <Button size="sm" loading={pending} onClick={() => run(() => seatNewGuests(eventId), (r) => `Seated ${r.seated} new ${r.seated === 1 ? "guest" : "guests"}`)}><UserPlus size={14} /> Seat {unplaced} new</Button>}
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => run(() => addCircle(eventId), () => "Added an empty circle")}><Plus size={14} /> Add circle</Button>
      <Button variant="ghost" size="sm" disabled={pending} onClick={() => {
        if (!confirm("Turn circles off? Guests stop seeing their circle. Nothing is deleted — turn them back on any time.")) return;
        run(() => setCircles(eventId, false), () => "Circles are off");
      }}><Power size={14} /> Turn off</Button>
    </div>
  );
}

const LENGTHS = [5, 10, 15, 20, 30, 45, 60];

/** Round number, its clock, and the two things a host does mid-event: start the next round, set the timer. */
export function RoundControls({ eventId, round, endsAt }: { eventId: string; round: number; endsAt: string | null }) {
  const [minutes, setMinutes] = useState(15);
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<{ error?: string } & Record<string, unknown>>, ok: (r: Record<string, unknown>) => string) => start(async () => {
    const r = await fn();
    if (r.error) return void toast.error(r.error);
    toast.success(ok(r));
    router.refresh();
  });
  return (
    <div data-round-controls className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-[22px] border border-separator bg-elevated p-4">
      <div className="min-w-[120px]">
        <div className="text-[12px] font-semibold uppercase tracking-wide text-tertiary">Round</div>
        <div className="flex items-baseline gap-2">
          <span className="numeral text-[28px] leading-none">{round}</span>
          <RoundClock endsAt={endsAt} className="text-[14px] font-semibold text-accent" />
          {!endsAt && <span className="text-[13px] text-tertiary">no timer</span>}
        </div>
      </div>
      <label className="flex items-center gap-2 text-[13px] font-medium text-secondary">
        Length
        <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} disabled={pending}
          className="h-9 rounded-full border-0 bg-sunken px-3 text-[13px] font-semibold text-fg outline-none">
          {LENGTHS.map((m) => <option key={m} value={m}>{m} min</option>)}
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" loading={pending} onClick={() => run(() => setRoundTimer(eventId, minutes), () => `Timer set: ${minutes} minutes`)}><Timer size={14} /> {endsAt ? "Restart timer" : "Start timer"}</Button>
        {endsAt && <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setRoundTimer(eventId, null), () => "Timer stopped")}>Stop timer</Button>}
        <Button size="sm" loading={pending} onClick={() => {
          if (!confirm(`Start round ${round + 1}? Everyone moves to a new circle with people they haven't sat with yet. Locks are cleared. Earlier chats stay open.`)) return;
          run(() => startRound(eventId, minutes), (r) => `Round ${r.round} started: ${r.made} circles, ${minutes} minutes`);
        }}><SkipForward size={14} /> Start round {round + 1}</Button>
      </div>
    </div>
  );
}

type SwitchRow = { id: string; label: string; hint: string; points: number; on: boolean; count: number };

/** The host picks which room challenges count at this event. */
export function ChallengeSwitches({ eventId, rows, guests }: { eventId: string; rows: SwitchRow[]; guests: number }) {
  const [state, setState] = useState(() => Object.fromEntries(rows.map((r) => [r.id, r.on])));
  const [, start] = useTransition();
  const router = useRouter();
  return (
    <ul className="divide-y divide-separator">
      {rows.map((r) => {
        const on = state[r.id];
        return (
          <li key={r.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[14px] font-semibold">{r.label} <span className="rounded-full bg-sunken px-1.5 text-[11px] font-bold text-secondary">+{r.points}</span></div>
              <div className="text-[12px] text-tertiary">{on ? `${r.count} of ${guests} done` : "Off"} · {r.hint}</div>
            </div>
            <button type="button" role="switch" aria-checked={on} aria-label={`${r.label} challenge`}
              onClick={() => {
                setState((s) => ({ ...s, [r.id]: !on }));
                start(async () => {
                  const res = await setChallenge(eventId, r.id, !on);
                  if (res.error) { toast.error(res.error); setState((s) => ({ ...s, [r.id]: on })); return; }
                  router.refresh();
                });
              }}
              className={cn("relative h-7 w-12 shrink-0 rounded-full transition", on ? "bg-accent" : "bg-separator-strong")}>
              <span className={cn("absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition", on ? "left-[22px]" : "left-0.5")} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
