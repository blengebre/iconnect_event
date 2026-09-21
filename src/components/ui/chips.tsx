"use client";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export function ChipGroup({ options, value, onChange, max, name, className }: {
  options: Array<{ id: string; label: string; hint?: string }> | string[];
  value: string[];
  onChange: (v: string[]) => void;
  max?: number;
  name?: string;
  className?: string;
}) {
  const opts = options.map((o) => (typeof o === "string" ? { id: o, label: o } : o));
  function toggle(id: string) {
    if (value.includes(id)) onChange(value.filter((v) => v !== id));
    else if (!max || value.length < max) onChange([...value, id]);
  }
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {name && <input type="hidden" name={name} value={JSON.stringify(value)} />}
      {opts.map((o) => {
        const on = value.includes(o.id);
        return (
          <button
            type="button"
            key={o.id}
            onClick={() => toggle(o.id)}
            aria-pressed={on}
            className={cn(
              "focus-ring inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[14px] font-medium transition-all duration-150 active:scale-[0.97]",
              on ? "border-accent bg-accent-tint text-accent" : "border-separator-strong bg-elevated text-fg hover:bg-sunken",
            )}
          >
            {on && <Check size={14} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function RadioCards<T extends string>({ options, value, onChange, name, columns = 1 }: {
  options: Array<{ id: T; label: string; hint?: string; icon?: React.ReactNode }>;
  value: T;
  onChange: (v: T) => void;
  name?: string;
  columns?: 1 | 2;
}) {
  return (
    <div className={cn("grid gap-2", columns === 2 && "sm:grid-cols-2")}>
      {name && <input type="hidden" name={name} value={value} />}
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            type="button"
            key={o.id}
            onClick={() => onChange(o.id)}
            aria-pressed={on}
            className={cn(
              "focus-ring flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-all duration-150 active:scale-[0.99]",
              on ? "border-accent bg-accent-tint" : "border-separator-strong bg-elevated hover:bg-sunken",
            )}
          >
            {o.icon && <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", on ? "bg-accent text-accent-fg" : "bg-sunken text-secondary")}>{o.icon}</span>}
            <span className="min-w-0 flex-1">
              <span className={cn("block text-[15px] font-medium", on && "text-accent")}>{o.label}</span>
              {o.hint && <span className="block text-[13px] text-secondary">{o.hint}</span>}
            </span>
            <span className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border", on ? "border-accent bg-accent text-accent-fg" : "border-separator-strong")}>
              {on && <Check size={12} strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
