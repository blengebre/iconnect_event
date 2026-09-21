"use client";
import { useState, useRef, useEffect } from "react";
import { CalendarPlus, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AddToCalendar({ icsUrl, googleUrl, variant = "outline", size = "md" }: { icsUrl: string; googleUrl: string; variant?: "outline" | "secondary" | "white" | "ghost"; size?: "sm" | "md" | "lg" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <Button type="button" variant={variant} size={size} onClick={() => setOpen((o) => !o)}><CalendarPlus size={16} /> Add to calendar <ChevronDown size={14} /></Button>
      {open && (
        <div className="animate-fade-up absolute left-0 top-12 z-20 w-56 overflow-hidden rounded-2xl border border-separator bg-elevated p-1.5 shadow-lg">
          <a href={googleUrl} target="_blank" rel="noreferrer" className="block rounded-xl px-3 py-2 text-[14px] text-fg hover:bg-sunken" onClick={() => setOpen(false)}>Google Calendar</a>
          <a href={icsUrl} className="block rounded-xl px-3 py-2 text-[14px] text-fg hover:bg-sunken" onClick={() => setOpen(false)}>Apple / Outlook (.ics)</a>
        </div>
      )}
    </div>
  );
}
