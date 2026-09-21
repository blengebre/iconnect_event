"use client";
import { useState } from "react";
import { X } from "lucide-react";

export function TagInput({ value, onChange, name, placeholder = "Type and press Enter", suggestions = [], max = 15 }: { value: string[]; onChange: (v: string[]) => void; name?: string; placeholder?: string; suggestions?: string[]; max?: number }) {
  const [draft, setDraft] = useState("");
  function add(raw: string) {
    const t = raw.trim().replace(/,$/, "");
    if (!t || value.some((v) => v.toLowerCase() === t.toLowerCase()) || value.length >= max) return;
    onChange([...value, t]);
    setDraft("");
  }
  const filtered = suggestions.filter((s) => draft && s.toLowerCase().includes(draft.toLowerCase()) && !value.includes(s)).slice(0, 6);
  return (
    <div>
      {name && <input type="hidden" name={name} value={JSON.stringify(value)} />}
      <div className="input flex flex-wrap items-center gap-1.5 py-1.5">
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-sunken px-2.5 py-1 text-[13px] font-medium">
            {v}
            <button type="button" onClick={() => onChange(value.filter((x) => x !== v))} aria-label={`Remove ${v}`} className="text-secondary hover:text-fg"><X size={13} /></button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(draft); } else if (e.key === "Backspace" && !draft && value.length) onChange(value.slice(0, -1)); }}
          onBlur={() => draft && add(draft)}
          placeholder={value.length ? "" : placeholder}
          className="min-w-[120px] flex-1 bg-transparent py-1 text-[15px] outline-none placeholder:text-tertiary"
        />
      </div>
      {filtered.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {filtered.map((s) => <button type="button" key={s} onClick={() => add(s)} className="rounded-full border border-separator-strong px-2.5 py-1 text-[13px] text-secondary hover:bg-sunken">{s}</button>)}
        </div>
      )}
    </div>
  );
}
