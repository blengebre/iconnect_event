"use client";
import { Plus, X, Search, Gift } from "lucide-react";
import { SO_CATEGORIES, SO_MAX, type SOItem } from "@/lib/constants";
import { cn } from "@/lib/utils";

const SEEK_PLACEHOLDERS: Record<string, string> = {
  funding: "Pre-seed round for a logistics app", jobs: "Senior frontend role, remote-friendly", talent: "Two Flutter engineers",
  cofounder: "Technical co-founder who loves payments", mentorship: "Someone who's scaled a B2B sales team", advice: "Help pricing a SaaS product",
  intros: "Intro to banks running pilots", customers: "Hotels to pilot our booking tool", partners: "Distribution partner in Hawassa",
  feedback: "Eyes on our onboarding flow", space: "Studio space for a weekend shoot", collab: "Illustrator for a children's book",
};
const OFFER_PLACEHOLDERS: Record<string, string> = {
  funding: "Angel cheques up to $25k in fintech", jobs: "Hiring 3 engineers at our Bole office", talent: "10 hrs/week of product design",
  cofounder: "Open to co-founding in agritech", mentorship: "Mentoring first-time founders", advice: "Go-to-market for consumer apps",
  intros: "Intros to Addis VCs and angels", customers: "We buy software for 40 clinics", partners: "Our network of 200 retail shops",
  feedback: "Honest UX reviews", space: "Free desk at our co-working space", collab: "Photography for creative projects",
};

function Side({ side, items, onChange }: { side: "seek" | "offer"; items: SOItem[]; onChange: (v: SOItem[]) => void }) {
  const isSeek = side === "seek";
  const used = items.map((i) => i.c);
  const free = SO_CATEGORIES.filter((c) => !used.includes(c.id));
  function update(i: number, patch: Partial<SOItem>) { onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it))); }
  return (
    <div className={cn("rounded-3xl border p-4", isSeek ? "border-accent/30 bg-accent-tint/40" : "border-emerald/30 bg-emerald-tint/50")}>
      <div className="mb-3 flex items-center gap-2">
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-xl text-white", isSeek ? "bg-accent" : "bg-emerald")}>{isSeek ? <Search size={16} /> : <Gift size={16} />}</span>
        <div>
          <div className="text-[15px] font-bold">{isSeek ? "I'm seeking" : "I can offer"}</div>
          <div className="text-[12px] text-secondary">{isSeek ? "What would make your week?" : "How could you help someone here?"}</div>
        </div>
        <span className="ml-auto text-[12px] text-tertiary">{items.length}/{SO_MAX}</span>
      </div>
      <div className="space-y-2.5">
        {items.map((it, i) => (
          <div key={it.c} className="rounded-2xl border border-separator bg-elevated p-2.5">
            <div className="flex items-center gap-2">
              <select aria-label={isSeek ? "Seeking category" : "Offering category"} value={it.c} onChange={(e) => update(i, { c: e.target.value })} className="input !h-9 !w-auto flex-1 !py-0 text-[14px] font-semibold">
                {SO_CATEGORIES.filter((c) => c.id === it.c || !used.includes(c.id)).map((c) => <option key={c.id} value={c.id}>{c[side]}</option>)}
              </select>
              <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="focus-ring flex h-9 w-9 items-center justify-center rounded-full text-tertiary hover:bg-sunken hover:text-fg" aria-label="Remove"><X size={16} /></button>
            </div>
            <input value={it.t} onChange={(e) => update(i, { t: e.target.value.slice(0, 160) })} maxLength={160} className="input mt-2 !h-10 text-[14px]"
              placeholder={(isSeek ? SEEK_PLACEHOLDERS : OFFER_PLACEHOLDERS)[it.c] ?? "Be specific"} aria-label="Details" />
          </div>
        ))}
        {items.length < SO_MAX && free.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {free.map((c) => (
              <button type="button" key={c.id} onClick={() => onChange([...items, { c: c.id, t: "" }])}
                className="focus-ring inline-flex items-center gap-1 rounded-full border border-separator-strong bg-elevated px-3 py-1.5 text-[13px] font-medium hover:border-fg">
                <Plus size={13} /> {c[side]}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Two-sided editor. Writes JSON to hidden inputs named `${prefix}seeking` / `${prefix}offering`. */
export function SeekOfferEditor({ seeking, offering, onChange, names = { seeking: "seeking", offering: "offering" } }: {
  seeking: SOItem[]; offering: SOItem[]; onChange: (v: { seeking: SOItem[]; offering: SOItem[] }) => void; names?: { seeking: string; offering: string };
}) {
  return (
    <div className="grid gap-3">
      <input type="hidden" name={names.seeking} value={JSON.stringify(seeking)} />
      <input type="hidden" name={names.offering} value={JSON.stringify(offering)} />
      <Side side="seek" items={seeking} onChange={(v) => onChange({ seeking: v, offering })} />
      <Side side="offer" items={offering} onChange={(v) => onChange({ seeking, offering: v })} />
    </div>
  );
}
