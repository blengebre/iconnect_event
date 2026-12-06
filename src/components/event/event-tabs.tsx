"use client";
import Link from "next/link";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "overview", label: "Overview", path: "" },
  { id: "guests", label: "Guests", path: "/guests" },
  { id: "matches", label: "For you", path: "/matches" },
  { id: "circle", label: "Circle", path: "/circle" },
  { id: "questions", label: "Questions", path: "/questions" },
  { id: "pass", label: "My pass", path: "/pass" },
] as const;

export function EventTabs({ slug, active, guests, pendingIntro, circles }: { slug: string; active: string; guests?: number; pendingIntro?: number; circles?: boolean }) {
  return (
    <nav className="no-scrollbar -mb-px flex gap-1 overflow-x-auto">
      {tabs.filter((t) => t.id !== "circle" || circles).map((t) => (
        <Link key={t.id} href={`/e/${slug}${t.path}`} className={cn("relative whitespace-nowrap px-3 py-3.5 text-[14px] font-semibold transition", active === t.id ? "text-fg" : "text-secondary hover:text-fg")}>
          {t.label}
          {t.id === "guests" && typeof guests === "number" && <span className="ml-1.5 rounded-full bg-sunken px-1.5 py-0.5 text-[11px] font-bold text-secondary">{guests}</span>}
          {t.id === "matches" && pendingIntro ? <span className="ml-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-bold text-white">{pendingIntro}</span> : null}
          {active === t.id && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-accent" />}
        </Link>
      ))}
    </nav>
  );
}
