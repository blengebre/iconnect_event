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
    <Link href={href ?? `/e/${event.slug}`} className={cn("group flex flex-col overflow-hidden rounded-[26px] border border-separator bg-elevated transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lg focus-ring", size === "lg" && "md:flex-row")}>
      <div className={cn("relative aspect-[16/10] overflow-hidden", size === "lg" && "md:aspect-auto md:w-1/2")}>
        <Image src={event.coverImage} alt="" fill sizes={size === "lg" ? "(max-width: 768px) 100vw, 620px" : "(max-width: 768px) 100vw, 33vw"} priority={priority} className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className="min-w-[48px] rounded-2xl bg-white px-2.5 py-1.5 text-center text-[#121110] shadow-md"><span className="block text-[10px] font-extrabold uppercase leading-none tracking-[0.08em] text-[#d93a24]">{d.month}</span><span className="block font-display text-[22px] font-extrabold leading-tight tracking-[-0.04em]">{d.day}</span></span>
          {phase === "live" && <Badge tone="red" className="live-dot bg-white text-red shadow-md">Live now</Badge>}
          {phase === "past" && <Badge className="bg-white/90 text-black shadow-md">Ended</Badge>}
        </div>
      </div>
      <div className={cn("flex flex-1 flex-col p-5", size === "lg" && "md:p-8")}>
        <div><span className="inline-flex items-center gap-1.5 rounded-full bg-accent-tint px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-accent-fg"><CategoryIcon id={event.category} size={12} /> {categoryLabel(event.category)}</span></div>
        <h3 className={cn("mt-3 font-display font-extrabold leading-[1.05] tracking-[-0.035em]", size === "lg" ? "text-[30px]" : "text-[20px]")}>{event.title}</h3>
        {event.tagline && size !== "sm" && <p className="mt-1 line-clamp-2 text-[14px] text-secondary">{event.tagline}</p>}
        <div className="mt-3 space-y-1 text-[13px] text-secondary">
          <div className="flex items-center gap-1.5"><CalendarDays size={14} /> {d.weekday}, {d.month} {d.day} · {formatTime(event.startsAt)}</div>
          <div className="flex items-center gap-1.5 truncate"><MapPin size={14} /> {event.venue}, {event.city}</div>
        </div>
        {(event.attendances?.length || event._count) && (
          <div className="mt-4 flex items-center gap-2 text-[13px] text-secondary">
            {event.attendances && event.attendances.length > 0 && <AvatarStack people={event.attendances.map((a) => a.user)} size={24} max={3} />}
            {event._count && <span className="font-semibold text-fg">{event._count.attendances} going</span>}
          </div>
        )}
      </div>
    </Link>
  );
}
