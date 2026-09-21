import Image from "next/image";
import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { categoryLabel } from "@/lib/constants";
import { CategoryIcon } from "@/components/category-icon";
import { cn, eventPhase, formatDay, formatTime } from "@/lib/utils";
import { AvatarStack } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export type EventCardData = {
  slug: string; title: string; tagline?: string | null; coverImage: string; category: string; venue: string; city: string;
  startsAt: Date; endsAt: Date; _count?: { attendances: number };
  attendances?: Array<{ user: { name: string; image?: string | null } }>;
};

export function EventCard({ event, priority, size = "md", href }: { event: EventCardData; priority?: boolean; size?: "sm" | "md" | "lg"; href?: string }) {
  const phase = eventPhase(event.startsAt, event.endsAt);
  const d = formatDay(event.startsAt);
  return (
    <Link href={href ?? `/e/${event.slug}`} className={cn("group flex flex-col overflow-hidden rounded-3xl border border-separator bg-elevated shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md focus-ring", size === "lg" && "md:flex-row")}>
      <div className={cn("relative aspect-[16/10] overflow-hidden", size === "lg" && "md:aspect-auto md:w-1/2")}>
        <Image src={event.coverImage} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" priority={priority} className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="rounded-xl bg-white px-2.5 py-1.5 text-center text-black shadow-md"><span className="block text-[10px] font-semibold uppercase leading-none text-red">{d.month}</span><span className="block text-[18px] font-bold leading-tight">{d.day}</span></span>
          {phase === "live" && <Badge tone="red" className="live-dot bg-white text-red shadow-md">Live now</Badge>}
          {phase === "past" && <Badge className="bg-white/90 text-black shadow-md">Ended</Badge>}
        </div>
      </div>
      <div className={cn("flex flex-1 flex-col p-4", size === "lg" && "md:p-7")}>
        <div className="flex items-center gap-1.5 text-[12px] font-medium text-secondary"><CategoryIcon id={event.category} size={13} /> {categoryLabel(event.category)}</div>
        <h3 className={cn("mt-1 font-semibold tracking-tight", size === "lg" ? "text-[24px]" : "text-[17px]")}>{event.title}</h3>
        {event.tagline && size !== "sm" && <p className="mt-1 line-clamp-2 text-[14px] text-secondary">{event.tagline}</p>}
        <div className="mt-3 space-y-1 text-[13px] text-secondary">
          <div className="flex items-center gap-1.5"><CalendarDays size={14} /> {d.weekday}, {d.month} {d.day} · {formatTime(event.startsAt)}</div>
          <div className="flex items-center gap-1.5 truncate"><MapPin size={14} /> {event.venue}, {event.city}</div>
        </div>
        {(event.attendances?.length || event._count) && (
          <div className="mt-4 flex items-center gap-2 text-[13px] text-secondary">
            {event.attendances && event.attendances.length > 0 && <AvatarStack people={event.attendances.map((a) => a.user)} size={24} max={3} />}
            {event._count && <span>{event._count.attendances} going</span>}
          </div>
        )}
      </div>
    </Link>
  );
}
