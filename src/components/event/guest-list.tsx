"use client";
import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { PersonCard } from "@/components/person-card";
import { EmptyState } from "@/components/ui/card";
import { cn, parseList } from "@/lib/utils";

type Guest = {
  id: string; name: string; image?: string | null; headline?: string | null; title?: string | null; company?: string | null; city?: string | null;
  status: string; roles: string; interests: string; industry?: string | null; intent?: string | null; goals: string[]; checkedIn: boolean; joinedAt: string; isOrganizer: boolean;
};

const filters = [
  { id: "all", label: "Everyone" },
  { id: "checkedin", label: "Here now" },
  { id: "HIRING", label: "Hiring" },
  { id: "OPEN_TO_WORK", label: "Open to work" },
  { id: "RAISING", label: "Raising" },
  { id: "INVESTING", label: "Investing" },
  { id: "Founder", label: "Founders" },
  { id: "Engineer", label: "Engineers" },
  { id: "Designer", label: "Designers" },
];

export function GuestList({ guests, slug, meId, myInterests }: { guests: Guest[]; slug: string; meId: string; myInterests: string[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return guests.filter((g) => {
      if (filter === "checkedin" && !g.checkedIn) return false;
      if (["HIRING", "OPEN_TO_WORK", "RAISING", "INVESTING"].includes(filter) && g.status !== filter) return false;
      if (["Founder", "Engineer", "Designer"].includes(filter) && !parseList(g.roles).includes(filter)) return false;
      if (!needle) return true;
      const hay = [g.name, g.headline, g.title, g.company, g.city, g.industry, g.intent, g.roles, g.interests].filter(Boolean).join(" ").toLowerCase();
      return hay.includes(needle);
    });
  }, [guests, q, filter]);
  const counts = useMemo(() => ({
    checkedin: guests.filter((g) => g.checkedIn).length,
    HIRING: guests.filter((g) => g.status === "HIRING").length,
    OPEN_TO_WORK: guests.filter((g) => g.status === "OPEN_TO_WORK").length,
    RAISING: guests.filter((g) => g.status === "RAISING").length,
    INVESTING: guests.filter((g) => g.status === "INVESTING").length,
    Founder: guests.filter((g) => parseList(g.roles).includes("Founder")).length,
    Engineer: guests.filter((g) => parseList(g.roles).includes("Engineer")).length,
    Designer: guests.filter((g) => parseList(g.roles).includes("Designer")).length,
  }), [guests]);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tertiary" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, company, skill, city…" className="input pl-10" />
        </div>
        <span className="text-[13px] text-secondary">{list.length} of {guests.length}</span>
      </div>
      <div className="no-scrollbar mb-5 flex gap-1.5 overflow-x-auto pb-1">
        {filters.map((f) => {
          const n = f.id === "all" ? guests.length : counts[f.id as keyof typeof counts];
          if (f.id !== "all" && !n) return null;
          return (
            <button key={f.id} onClick={() => setFilter(f.id)} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition", filter === f.id ? "border-fg bg-fg text-bg" : "border-separator-strong bg-elevated text-secondary hover:bg-sunken")}>
              {f.label} <span className={cn("ml-1", filter === f.id ? "opacity-70" : "text-tertiary")}>{n}</span>
            </button>
          );
        })}
      </div>
      {list.length === 0 ? (
        <EmptyState icon={<Users size={22} />} title="No one matches that" body="Try a different search or filter." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((g) => (
            <PersonCard key={g.id} person={g} href={`/u/${g.id}?event=${slug}`} isYou={g.id === meId} checkedIn={g.checkedIn} highlightInterests={myInterests}
              footer={g.intent ? <p className="rounded-xl bg-sunken px-3 py-2 text-[13px] text-secondary">&ldquo;{g.intent}&rdquo;</p> : g.isOrganizer ? <p className="text-[12px] font-medium text-accent">Host</p> : null} />
          ))}
        </div>
      )}
    </div>
  );
}
