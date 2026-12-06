"use client";
import { useState } from "react";
import { Plus, Trash2, Eye, EyeOff, ArrowUp, ArrowDown } from "lucide-react";
import { JOIN_QUESTIONS_MAX, type JoinQuestion } from "@/lib/constants";
import { cn } from "@/lib/utils";

const TYPES = [
  { id: "text", label: "Short text" },
  { id: "single", label: "One choice" },
  { id: "multi", label: "Multiple choice" },
] as const;

const STARTERS: Array<Omit<JoinQuestion, "id">> = [
  { label: "Which session are you most excited about?", type: "text", options: [], public: false },
  { label: "How did you hear about this event?", type: "single", options: ["Friend", "Social media", "Newsletter", "Other"], public: false },
  { label: "What stage is your company at?", type: "single", options: ["Idea", "Pre-seed", "Seed", "Series A+", "Not a founder"], public: true },
  { label: "Dietary needs?", type: "text", options: [], public: false },
];

function newId() { return Math.random().toString(36).slice(2, 10); }

export function JoinQuestionsEditor({ initial }: { initial: JoinQuestion[] }) {
  const [qs, setQs] = useState<JoinQuestion[]>(initial);
  const update = (i: number, patch: Partial<JoinQuestion>) => setQs((all) => all.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const move = (i: number, d: -1 | 1) => setQs((all) => { const n = [...all]; const t = n[i + d]; if (!t) return all; n[i + d] = n[i]; n[i] = t; return n; });
  const add = (q?: Omit<JoinQuestion, "id">) => setQs((all) => (all.length >= JOIN_QUESTIONS_MAX ? all : [...all, { id: newId(), ...(q ?? { label: "", type: "text", options: [], public: false }) }]));
  const unused = STARTERS.filter((s) => !qs.some((q) => q.label === s.label));

  return (
    <div className="space-y-3">
      <input type="hidden" name="questions" value={JSON.stringify(qs.filter((q) => q.label.trim()))} />
      {qs.map((q, i) => (
        <div key={q.id} className="rounded-3xl border border-separator-strong bg-elevated p-4">
          <div className="flex items-start gap-2">
            <span className="numeral mt-2 w-6 text-[15px] text-tertiary">{i + 1}</span>
            <div className="min-w-0 flex-1 space-y-2.5">
              <input value={q.label} onChange={(e) => update(i, { label: e.target.value.slice(0, 140) })} className="input font-medium" placeholder="Ask your guests something" aria-label={`Question ${i + 1}`} />
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-full bg-sunken p-0.5">
                  {TYPES.map((t) => (
                    <button type="button" key={t.id} onClick={() => update(i, { type: t.id, options: t.id === "text" ? [] : q.options.length ? q.options : ["", ""] })}
                      className={cn("rounded-full px-3 py-1 text-[12px] font-semibold transition", q.type === t.id ? "bg-elevated text-fg shadow-sm" : "text-secondary hover:text-fg")}>{t.label}</button>
                  ))}
                </div>
                <button type="button" onClick={() => update(i, { public: !q.public })} aria-pressed={q.public}
                  className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold", q.public ? "bg-emerald-tint text-emerald" : "bg-sunken text-secondary")}>
                  {q.public ? <Eye size={13} /> : <EyeOff size={13} />} {q.public ? "Shown on guest card" : "Private to you"}
                </button>
              </div>
              {q.type !== "text" && (
                <div className="space-y-1.5">
                  {q.options.map((o, k) => (
                    <div key={k} className="flex items-center gap-2">
                      <span className={cn("h-4 w-4 shrink-0 border-2 border-separator-strong", q.type === "single" ? "rounded-full" : "rounded")} />
                      <input value={o} onChange={(e) => update(i, { options: q.options.map((x, m) => (m === k ? e.target.value.slice(0, 60) : x)) })} className="input !h-9 text-[14px]" placeholder={`Option ${k + 1}`} aria-label={`Option ${k + 1}`} />
                      <button type="button" onClick={() => update(i, { options: q.options.filter((_, m) => m !== k) })} className="text-tertiary hover:text-red" aria-label="Remove option"><Trash2 size={15} /></button>
                    </div>
                  ))}
                  {q.options.length < 8 && <button type="button" onClick={() => update(i, { options: [...q.options, ""] })} className="text-[13px] font-semibold text-accent hover:underline">+ Add option</button>}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-0.5">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="rounded-full p-1.5 text-tertiary hover:bg-sunken disabled:opacity-30" aria-label="Move up"><ArrowUp size={15} /></button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === qs.length - 1} className="rounded-full p-1.5 text-tertiary hover:bg-sunken disabled:opacity-30" aria-label="Move down"><ArrowDown size={15} /></button>
              <button type="button" onClick={() => setQs((all) => all.filter((_, j) => j !== i))} className="rounded-full p-1.5 text-tertiary hover:bg-red-tint hover:text-red" aria-label="Delete question"><Trash2 size={15} /></button>
            </div>
          </div>
        </div>
      ))}
      {qs.length < JOIN_QUESTIONS_MAX ? (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => add()} className="inline-flex items-center gap-1.5 rounded-full bg-fg px-4 py-2 text-[13px] font-semibold text-bg"><Plus size={14} /> Add a question</button>
          {unused.slice(0, 3).map((s) => (
            <button type="button" key={s.label} onClick={() => add(s)} className="rounded-full border border-separator-strong px-3 py-1.5 text-[13px] text-secondary hover:border-fg hover:text-fg">{s.label}</button>
          ))}
        </div>
      ) : <p className="text-[13px] text-tertiary">That&apos;s the maximum of {JOIN_QUESTIONS_MAX} — short forms get more answers.</p>}
    </div>
  );
}
