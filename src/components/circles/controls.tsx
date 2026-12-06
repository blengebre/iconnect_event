"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Power, Shuffle, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addCircle, remakeCircles, seatNewGuests, setCircles } from "@/actions/circles";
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
