import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin, QrCode, Settings } from "lucide-react";
import { categoryLabel } from "@/lib/constants";
import { CategoryIcon } from "@/components/category-icon";
import { eventPhase, formatEventDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EventTabs } from "./event-tabs";

type Ev = { slug: string; title: string; coverImage: string; category: string; venue: string; city: string; startsAt: Date; endsAt: Date; _count: { attendances: number }; circlesEnabled?: boolean };

/** Compact header used on attendee sub-pages (guests, matches, pass). */
export function EventSubHeader({ event, isOrganizer, active, pendingIntro }: { event: Ev; isOrganizer: boolean; active: "overview" | "guests" | "matches" | "questions" | "pass" | "circle"; pendingIntro?: number }) {
  const phase = eventPhase(event.startsAt, event.endsAt);
  return (
    <div className="-mx-4 -mt-6 mb-6 sm:-mx-6">
      <div className="relative h-40 overflow-hidden sm:h-48">
        <Image src={event.coverImage} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl items-end justify-between gap-4 px-4 pb-4 sm:px-6">
          <div className="min-w-0 text-white">
            <div className="mb-1 flex items-center gap-2 text-[12px] font-medium text-white/85">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 font-bold uppercase tracking-[0.06em] backdrop-blur-sm"><CategoryIcon id={event.category} size={12} /> {categoryLabel(event.category)}</span>
              {phase === "live" && <Badge tone="red" className="live-dot bg-white text-red">Live</Badge>}
            </div>
            <Link href={`/e/${event.slug}`} className="block truncate font-display text-[28px] font-extrabold tracking-[-0.04em] sm:text-[36px]">{event.title}</Link>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[13px] text-white/85">
              <span className="inline-flex items-center gap-1"><CalendarDays size={13} /> {formatEventDate(event.startsAt, event.endsAt)}</span>
              <span className="inline-flex items-center gap-1"><MapPin size={13} /> {event.venue}, {event.city}</span>
            </div>
          </div>
          {isOrganizer && (
            <div className="hidden shrink-0 gap-2 sm:flex">
              <Button href={`/e/${event.slug}/poster`} variant="white" size="sm"><QrCode size={15} /> QR poster</Button>
              <Button href={`/dashboard/${event.slug}`} variant="white" size="sm"><Settings size={15} /> Manage</Button>
            </div>
          )}
        </div>
      </div>
      <div className="chrome sticky top-[68px] z-30 border-b border-separator">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <EventTabs slug={event.slug} active={active} guests={event._count.attendances} pendingIntro={pendingIntro} circles={event.circlesEnabled} />
        </div>
      </div>
    </div>
  );
}
