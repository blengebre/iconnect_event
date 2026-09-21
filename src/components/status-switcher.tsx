"use client";
import { useState, useTransition } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { setStatus } from "@/actions/profile";
import { cn } from "@/lib/utils";

export function StatusSwitcher({ current, options }: { current: string; options: Array<{ id: string; label: string }> }) {
  const [value, setValue] = useState(current);
  const [pending, start] = useTransition();
  return (
    <span className="relative inline-flex items-center">
      <select value={value} disabled={pending} onChange={(e) => { const v = e.target.value; setValue(v); start(async () => { await setStatus(v); toast.success("Status updated everywhere"); }); }}
        className={cn("appearance-none rounded-full border border-separator-strong bg-elevated py-1 pl-3 pr-8 text-[14px] font-medium text-fg focus-ring", pending && "opacity-60")}>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label.toLowerCase()}</option>)}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2.5 text-secondary" />
    </span>
  );
}
