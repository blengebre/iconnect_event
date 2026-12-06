import { Search, Gift, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

/** Seeking vs offering per category: shows where the room has demand nobody is supplying. */
export function SupplyDemand({ rows }: { rows: Array<{ id: string; label: string; seek: number; offer: number }> }) {
  const shown = rows.filter((r) => r.seek || r.offer).sort((a, b) => b.seek + b.offer - (a.seek + a.offer));
  if (!shown.length) return <p className="text-[14px] text-secondary">Guests add what they&apos;re seeking and offering when they join.</p>;
  const max = Math.max(...shown.map((r) => Math.max(r.seek, r.offer)));
  const gaps = shown.filter((r) => r.seek >= 2 && r.offer * 2 < r.seek);
  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-[12px] font-semibold text-secondary">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-accent" /> <Search size={12} /> Seeking</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald" /> <Gift size={12} /> Offering</span>
      </div>
      <ul className="space-y-2.5">
        {shown.map((r) => (
          <li key={r.id} className="grid grid-cols-[136px_1fr_1fr] items-center gap-2 text-[13px]">
            <span className="truncate font-semibold">{r.label}</span>
            <span className="flex justify-end"><span className="flex h-5 items-center justify-end rounded-l-full bg-accent pr-1.5 text-[11px] font-bold text-white" style={{ width: `${Math.max(r.seek ? 14 : 0, (r.seek / max) * 100)}%` }}>{r.seek || ""}</span></span>
            <span className="flex"><span className="flex h-5 items-center rounded-r-full bg-emerald pl-1.5 text-[11px] font-bold text-white" style={{ width: `${Math.max(r.offer ? 14 : 0, (r.offer / max) * 100)}%` }}>{r.offer || ""}</span></span>
          </li>
        ))}
      </ul>
      {gaps.length > 0 && (
        <div className="mt-4 flex gap-2 rounded-2xl bg-gold-tint p-3 text-[13px]">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-yellow" />
          <span><b>Gap:</b> {gaps.map((g) => `${g.seek} want ${g.label.toLowerCase()}, ${g.offer} offer it`).join("; ")}. Invite a few people who can help — or call it out in an announcement.</span>
        </div>
      )}
    </div>
  );
}

/** Post-event results: Yes / Partly / No and goal completion. */
export function Results({ yes, partly, no, responded, guests, goalHit, withGoal, notes }: {
  yes: number; partly: number; no: number; responded: number; guests: number; goalHit: number; withGoal: number; notes: Array<{ name: string; outcome: string; note: string }>;
}) {
  const reached = responded ? Math.round(((yes + partly * 0.5) / responded) * 100) : 0;
  const seg = (n: number) => (responded ? (n / responded) * 100 : 0);
  return (
    <div>
      <div className="flex flex-wrap items-end gap-6">
        <div>
          <div className="numeral text-[56px] leading-none">{responded ? `${Math.round((yes / responded) * 100)}%` : "—"}</div>
          <div className="mt-1 text-[13px] text-secondary">of guests who answered got what they came for</div>
        </div>
        <div className="text-[13px] text-secondary">
          <div><b className="text-fg">{responded}</b> of {guests} answered</div>
          <div><b className="text-fg">{goalHit}</b> of {withGoal} hit their meeting goal</div>
          {responded > 0 && <div>Weighted score <b className="text-fg">{reached}</b>/100</div>}
        </div>
      </div>
      {responded > 0 && (
        <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-sunken">
          <span className="bg-emerald" style={{ width: `${seg(yes)}%` }} title={`Yes: ${yes}`} />
          <span className="bg-gold" style={{ width: `${seg(partly)}%` }} title={`Partly: ${partly}`} />
          <span className="bg-accent" style={{ width: `${seg(no)}%` }} title={`No: ${no}`} />
        </div>
      )}
      {responded > 0 && <div className="mt-2 flex gap-4 text-[12px] text-secondary"><span>● <b className="text-emerald">Yes</b> {yes}</span><span>● <b className="text-yellow">Partly</b> {partly}</span><span>● <b className="text-accent">No</b> {no}</span></div>}
      {notes.length > 0 && (
        <ul className="mt-4 space-y-2">
          {notes.map((n, i) => (
            <li key={i} className="rounded-2xl bg-sunken px-3 py-2 text-[13px]">
              <span className={cn("mr-1.5 text-[11px] font-bold uppercase", n.outcome === "YES" ? "text-emerald" : n.outcome === "PARTLY" ? "text-yellow" : "text-accent")}>{n.outcome === "PARTLY" ? "Partly" : n.outcome === "YES" ? "Yes" : "No"}</span>
              &ldquo;{n.note}&rdquo; <span className="text-tertiary">— {n.name}</span>
            </li>
          ))}
        </ul>
      )}
      {!responded && <p className="mt-3 text-[13px] text-tertiary">Guests are asked the morning after the event.</p>}
    </div>
  );
}
