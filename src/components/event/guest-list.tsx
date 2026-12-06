"use client";
import { useCallback, useMemo, useState } from "react";
import { Search, Users } from "lucide-react";
import { PersonCard } from "@/components/person-card";
import { EmptyState } from "@/components/ui/card";
import { cn, parseList } from "@/lib/utils";
import type { SOItem } from "@/lib/constants";

type Guest = {
  id: string; name: string; image?: string | null; headline?: string | null; title?: string | null; company?: string | null; city?: string | null;
  status: string; roles: string; interests: string; industry?: string | null; intent?: string | null; goals: string[]; checkedIn: boolean; joinedAt: string; isOrganizer: boolean;
  seeking: SOItem[]; offering: SOItem[]; publicAnswers: Array<{ label: string; answer: string }>;
};

const filters = [
  { id: "all", label: "Everyone" },
  { id: "helpsme", label: "Can help you" },
  { id: "ineedme", label: "You can help" },
  { id: "checkedin", label: "Here now" },
  { id: "HIRING", label: "Hiring" },
  { id: "OPEN_TO_WORK", label: "Open to work" },
  { id: "RAISING", label: "Raising" },
  { id: "INVESTING", label: "Investing" },
  { id: "Founder", label: "Founders" },
  { id: "Engineer", label: "Engineers" },
  { id: "Designer", label: "Designers" },
];

export function GuestList({ guests, slug, meId, myInterests, helpfulOffers = [], seeksICanAnswer = [] }: { guests: Guest[]; slug: string; meId: string; myInterests: string[]; helpfulOffers?: string[]; seeksICanAnswer?: string[] }) {
  const helpsMe = useCallback((g: Guest) => g.id !== meId && g.offering.some((o) => helpfulOffers.includes(o.c)), [meId, helpfulOffers]);
  const needsMe = useCallback((g: Guest) => g.id !== meId && g.seeking.some((o) => seeksICanAnswer.includes(o.c)), [meId, seeksICanAnswer]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return guests.filter((g) => {
      if (filter === "checkedin" && !g.checkedIn) return false;
      if (filter === "helpsme" && !helpsMe(g)) return false;
      if (filter === "ineedme" && !needsMe(g)) return false;
      if (["HIRING", "OPEN_TO_WORK", "RAISING", "INVESTING"].includes(filter) && g.status !== filter) return false;
      if (["Founder", "Engineer", "Designer"].includes(filter) && !parseList(g.roles).includes(filter)) return false;
      if (!needle) return true;
      const hay = [g.name, g.headline, g.title, g.company, g.city, g.industry, g.intent, g.roles, g.interests, ...g.seeking.map((x) => x.t), ...g.offering.map((x) => x.t), ...g.publicAnswers.map((x) => x.answer)].filter(Boolean).join(" ").toLowerCase();
      return hay.includes(needle);
    });
  }, [guests, q, filter, helpsMe, needsMe]);
  const counts = useMemo(() => ({
    checkedin: guests.filter((g) => g.checkedIn).length,
    helpsme: guests.filter(helpsMe).length,
    ineedme: guests.filter(needsMe).length,
    HIRING: guests.filter((g) => g.status === "HIRING").length,
    OPEN_TO_WORK: guests.filter((g) => g.status === "OPEN_TO_WORK").length,
    RAISING: guests.filter((g) => g.status === "RAISING").length,
    INVESTING: guests.filter((g) => g.status === "INVESTING").length,
    Founder: guests.filter((g) => parseList(g.roles).includes("Founder")).length,
    Engineer: guests.filter((g) => parseList(g.roles).includes("Engineer")).length,
    Designer: guests.filter((g) => parseList(g.roles).includes("Designer")).length,
  }), [guests, helpsMe, needsMe]);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tertiary" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, company, what they seek or offer…" className="input pl-10" />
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
              so={{ seeking: g.seeking, offering: g.offering, highlightOffer: g.id === meId ? [] : helpfulOffers, highlightSeek: g.id === meId ? [] : seeksICanAnswer }}
              footer={(g.intent || g.publicAnswers.length || g.isOrganizer) ? (
                <div className="space-y-1.5">
                  {g.intent && <p className="rounded-xl bg-sunken px-3 py-2 text-[13px] text-secondary">&ldquo;{g.intent}&rdquo;</p>}
                  {g.publicAnswers.slice(0, 2).map((a) => <p key={a.label} className="text-[12px] text-secondary"><span className="text-tertiary">{a.label}</span> · <span className="font-medium text-fg">{a.answer}</span></p>)}
                  {g.isOrganizer && <p className="text-[12px] font-medium text-accent">Host</p>}
                </div>
              ) : null} />
          ))}
        </div>
      )}
    </div>
  );
}
