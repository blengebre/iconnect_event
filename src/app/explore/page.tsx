import Link from "next/link";
import { db } from "@/lib/db";
import { Shell } from "@/components/nav/shell";
import { EventCard } from "@/components/event/event-card";
import { EmptyState } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CATEGORIES, CITIES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { CalendarDays } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";

export const metadata = { title: "Explore events" };

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ category?: string; city?: string; when?: string }> }) {
  const sp = await searchParams;
  const showPast = sp.when === "past";
  const events = await db.event.findMany({
    where: {
      isPublished: true,
      ...(showPast ? { endsAt: { lt: new Date() } } : { endsAt: { gte: new Date() } }),
      ...(sp.category ? { category: sp.category } : {}),
      ...(sp.city ? { city: sp.city } : {}),
    },
    orderBy: { startsAt: showPast ? "desc" : "asc" },
    include: { _count: { select: { attendances: true } }, attendances: { take: 4, include: { user: { select: { name: true, image: true } } } } },
    take: 60,
  });
  const cities = await db.event.groupBy({ by: ["city"], where: { isPublished: true }, _count: true, orderBy: { _count: { city: "desc" } } });
  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { ...sp, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const q = p.toString();
    return `/explore${q ? `?${q}` : ""}`;
  };

  return (
    <Shell wide>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-[32px] font-semibold tracking-tight">Explore events</h1><p className="mt-1 text-[15px] text-secondary">Find your people at meetups, summits and gatherings across Ethiopia.</p></div>
        <div className="flex rounded-full bg-sunken p-1 text-[13px] font-medium">
          <Link href={link({ when: undefined })} className={cn("rounded-full px-3.5 py-1.5", !showPast ? "bg-elevated shadow-sm" : "text-secondary")}>Upcoming</Link>
          <Link href={link({ when: "past" })} className={cn("rounded-full px-3.5 py-1.5", showPast ? "bg-elevated shadow-sm" : "text-secondary")}>Past</Link>
        </div>
      </div>
      <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-1">
        <Link href={link({ category: undefined })} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium", !sp.category ? "border-fg bg-fg text-bg" : "border-separator-strong bg-elevated text-secondary hover:bg-sunken")}>All</Link>
        {CATEGORIES.map((c) => <Link key={c.id} href={link({ category: c.id })} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium", sp.category === c.id ? "border-fg bg-fg text-bg" : "border-separator-strong bg-elevated text-secondary hover:bg-sunken")}><CategoryIcon id={c.id} size={13} className="mr-1.5 inline" />{c.label}</Link>)}
      </div>
      <div className="no-scrollbar mb-6 flex gap-1.5 overflow-x-auto pb-1">
        <Link href={link({ city: undefined })} className={cn("shrink-0 rounded-full px-3 py-1 text-[13px]", !sp.city ? "bg-accent-tint font-medium text-accent" : "text-secondary hover:bg-sunken")}>Anywhere</Link>
        {[...new Set([...cities.map((c) => c.city), ...CITIES])].slice(0, 9).map((c) => <Link key={c} href={link({ city: c })} className={cn("shrink-0 rounded-full px-3 py-1 text-[13px]", sp.city === c ? "bg-accent-tint font-medium text-accent" : "text-secondary hover:bg-sunken")}>{c}</Link>)}
      </div>
      {events.length === 0 ? (
        <EmptyState icon={<CalendarDays size={22} />} title="No events match" body="Try another category or city, or host one yourself." action={<Button href="/events/new">Host an event</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{events.map((e, i) => <EventCard key={e.id} event={e} priority={i < 3} />)}</div>
      )}
    </Shell>
  );
}
