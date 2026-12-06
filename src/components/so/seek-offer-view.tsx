import { Search, Gift } from "lucide-react";
import { soLabel, type SOItem } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Read-only seeking/offering. `highlight` marks categories that match the viewer. */
export function SeekOfferView({ seeking, offering, compact, highlightSeek = [], highlightOffer = [] }: {
  seeking: SOItem[]; offering: SOItem[]; compact?: boolean; highlightSeek?: string[]; highlightOffer?: string[];
}) {
  if (!seeking.length && !offering.length) return null;
  if (compact) {
    return (
      <div className="space-y-1.5">
        {seeking.slice(0, 2).map((s) => (
          <SORow key={"s" + s.c} side="seek" item={s} hit={highlightSeek.includes(s.c)} />
        ))}
        {offering.slice(0, 2).map((s) => (
          <SORow key={"o" + s.c} side="offer" item={s} hit={highlightOffer.includes(s.c)} />
        ))}
      </div>
    );
  }
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[{ side: "seek" as const, items: seeking, hl: highlightSeek }, { side: "offer" as const, items: offering, hl: highlightOffer }].map(({ side, items, hl }) => (
        <div key={side} className={cn("rounded-3xl p-4", side === "seek" ? "bg-accent-tint/60" : "bg-emerald-tint/70")}>
          <div className={cn("eyebrow mb-2 flex items-center gap-1.5", side === "seek" ? "text-accent" : "text-emerald")}>
            {side === "seek" ? <Search size={13} /> : <Gift size={13} />} {side === "seek" ? "Seeking" : "Offering"}
          </div>
          {items.length ? (
            <ul className="space-y-2.5">
              {items.map((it) => (
                <li key={it.c} className={cn("rounded-2xl bg-elevated px-3 py-2.5", hl.includes(it.c) && "ring-2 ring-gold")}>
                  <div className="text-[14px] font-bold">{soLabel(it.c, side)}{hl.includes(it.c) && <span className="ml-1.5 rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink">Match</span>}</div>
                  {it.t && <div className="mt-0.5 text-[13px] text-secondary">{it.t}</div>}
                </li>
              ))}
            </ul>
          ) : <p className="text-[13px] text-tertiary">Nothing listed yet.</p>}
        </div>
      ))}
    </div>
  );
}

function SORow({ side, item, hit }: { side: "seek" | "offer"; item: SOItem; hit?: boolean }) {
  return (
    <div className={cn("flex items-start gap-2 rounded-xl px-2.5 py-1.5 text-[13px]", side === "seek" ? "bg-accent-tint/60" : "bg-emerald-tint/70", hit && "ring-2 ring-gold")}>
      <span className={cn("mt-0.5 shrink-0", side === "seek" ? "text-accent" : "text-emerald")}>{side === "seek" ? <Search size={13} /> : <Gift size={13} />}</span>
      <span className="min-w-0">
        <span className="font-semibold">{soLabel(item.c, side)}</span>
        {item.t && <span className="text-secondary"> · {item.t}</span>}
      </span>
    </div>
  );
}
