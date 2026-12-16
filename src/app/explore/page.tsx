import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Shell } from "@/components/nav/shell";
import { EventCard } from "@/components/event/event-card";
import { EmptyState } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CATEGORIES, CITIES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { CalendarDays, Search, ArrowRight } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ category?: string; city?: string }> }): Promise<Metadata> {
  const sp = await searchParams;
  const cat = CATEGORIES.find((c) => c.id === sp.category);
  const parts = [cat?.label, sp.city, "Events"].filter(Boolean);
  const title = parts.join(" ") + " — Explore";
  const description = `Discover ${cat?.label?.toLowerCase() ?? ""} events${sp.city ? ` in ${sp.city}` : " across Ethiopia"}. Free to browse, easy to join.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
  };
}

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ category?: string; city?: string; when?: string; q?: string }> }) {
  const [sp, user] = await Promise.all([searchParams, getCurrentUser()]);
  const showPast = sp.when === "past";
  const q = sp.q?.trim().toLowerCase() || "";
  const found = await db.event.findMany({
    where: {
      isPublished: true,
      ...(showPast ? { endsAt: { lt: new Date() } } : { endsAt: { gte: new Date() } }),
      ...(sp.category ? { category: sp.category } : {}),
      ...(sp.city ? { city: sp.city } : {}),
    },
    orderBy: { startsAt: showPast ? "desc" : "asc" },
    include: { _count: { select: { attendances: true } }, attendances: { take: 4, include: { user: { select: { name: true, image: true } } } } },
    // Text search runs in JS: case-insensitive matching differs between SQLite (dev) and Postgres (prod).
    take: q ? undefined : 60,
  });
  const events = q
    ? found.filter((e) => [e.title, e.tagline, e.description, e.venue, e.city, e.tags].some((f) => f?.toLowerCase().includes(q))).slice(0, 60)
    : found;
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
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-accent">Across Ethiopia</p>
          <h1 className="mt-2 text-[44px] font-extrabold leading-[0.95] tracking-[-0.045em] sm:text-[56px]">Explore events</h1>
          <p className="mt-3 text-[16px] leading-relaxed text-secondary">Find your people at meetups, summits and gatherings.</p>
        </div>
        <div className="flex rounded-full bg-sunken p-1 text-[13px] font-semibold">
          <Link href={link({ when: undefined })} className={cn("rounded-full px-4 py-2 transition-colors duration-200", !showPast ? "bg-fg text-bg shadow-sm" : "text-secondary hover:text-fg")}>Upcoming</Link>
          <Link href={link({ when: "past" })} className={cn("rounded-full px-4 py-2 transition-colors duration-200", showPast ? "bg-fg text-bg shadow-sm" : "text-secondary hover:text-fg")}>Past</Link>
        </div>
      </div>
      <form action="/explore" className="mb-6 flex items-center gap-2 rounded-full border-[1.5px] border-separator-strong bg-elevated py-1.5 pl-5 pr-1.5 shadow-sm transition-shadow duration-200 focus-within:border-fg focus-within:shadow-md">
        <Search size={18} className="shrink-0 text-tertiary" />
        <input name="q" defaultValue={sp.q ?? ""} aria-label="Search events" placeholder="Search events, venues, topics" className="h-10 w-full border-0 bg-transparent text-[15px] outline-none placeholder:text-tertiary" />
        {sp.category && <input type="hidden" name="category" value={sp.category} />}
        {sp.city && <input type="hidden" name="city" value={sp.city} />}
        {sp.when && <input type="hidden" name="when" value={sp.when} />}
        <button className="focus-ring h-10 shrink-0 rounded-full bg-accent px-5 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-accent-hover">Search</button>
      </form>
      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto pb-1">
        <Link href={link({ category: undefined })} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200", !sp.category ? "border-fg bg-fg text-bg shadow-sm" : "border-separator-strong bg-elevated text-secondary hover:bg-sunken hover:border-fg/20")}>All</Link>
        {CATEGORIES.map((c) => <Link key={c.id} href={link({ category: c.id })} className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200", sp.category === c.id ? "border-fg bg-fg text-bg shadow-sm" : "border-separator-strong bg-elevated text-secondary hover:bg-sunken hover:border-fg/20")}><CategoryIcon id={c.id} size={13} className="mr-1.5 inline" />{c.label}</Link>)}
      </div>
      <div className="no-scrollbar mb-7 flex gap-2 overflow-x-auto pb-1">
        <Link href={link({ city: undefined })} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-200", !sp.city ? "bg-accent-tint font-semibold text-accent-fg" : "text-secondary hover:bg-sunken")}>Anywhere</Link>
        {[...new Set([...cities.map((c) => c.city), ...CITIES])].slice(0, 9).map((c) => <Link key={c} href={link({ city: c })} className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-200", sp.city === c ? "bg-accent-tint font-semibold text-accent-fg" : "text-secondary hover:bg-sunken")}>{c}</Link>)}
      </div>
      {events.length === 0 ? (
        <EmptyState icon={<CalendarDays size={22} />} title="No events match" body="Try another category or city, or host one yourself." action={<Button href="/events/new">Host an event</Button>} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{events.map((e, i) => <EventCard key={e.id} event={e} priority={i < 3} />)}</div>
      )}
      {!user && events.length > 0 && (
        <section className="mt-12 rounded-[28px] bg-accent-tint p-8 text-center">
          <h2 className="font-display text-[28px] font-extrabold tracking-[-0.04em]">Join the community</h2>
          <p className="mx-auto mt-2 max-w-md text-[15px] text-secondary">Sign up for free to get matched with the right people, save events, and check in with a QR code.</p>
          <Button href="/signup" size="lg" className="mt-5">Get started <ArrowRight size={16} /></Button>
        </section>
      )}
    </Shell>
  );
}
