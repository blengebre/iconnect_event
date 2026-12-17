import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell } from "@/components/nav/shell";
import { EmptyState } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { eventPhase, formatShortDate } from "@/lib/utils";
import { CalendarDays, Plus, BarChart3, Pencil, QrCode } from "lucide-react";
import Image from "next/image";

export const metadata = { title: "Events I host" };

export default async function MyEventsPage() {
  const user = await requireUser("/me/events");
  const events = await db.event.findMany({ where: { organizerId: user.id }, orderBy: { startsAt: "desc" }, include: { _count: { select: { attendances: true } } } });
  return (
    <Shell>
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-end justify-between"><div><h1 className="font-display text-[40px] font-extrabold tracking-[-0.04em]">Events I host</h1><p className="mt-1 text-[15px] text-secondary">Manage invites, guests and check-in.</p></div><div className="flex gap-2"><Button href="/me/analytics" variant="secondary"><BarChart3 size={16} /> Analytics</Button><Button href="/events/new"><Plus size={16} /> New event</Button></div></div>
        {events.length === 0 ? (
          <EmptyState icon={<CalendarDays size={22} />} title="You haven't hosted anything yet" body="Invite page, QR poster and dashboard included." action={<Button href="/events/new">Create an event</Button>} />
        ) : (
          <ul className="space-y-3">
            {events.map((e) => { const phase = eventPhase(e.startsAt, e.endsAt); return (
              <li key={e.id} className="flex flex-wrap items-center gap-4 rounded-3xl border border-separator bg-elevated p-3 pr-4">
                <Link href={`/dashboard/${e.slug}`} className="relative h-20 w-32 shrink-0 overflow-hidden rounded-2xl"><Image src={e.coverImage} alt="" fill sizes="160px" className="object-cover" /></Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><Link href={`/dashboard/${e.slug}`} className="text-[16px] font-semibold hover:underline">{e.title}</Link>{phase === "live" && <Badge tone="red" size="xs" className="live-dot">Live</Badge>}{!e.isPublished && <Badge size="xs">Unlisted</Badge>}</div>
                  <div className="text-[13px] text-secondary">{formatShortDate(e.startsAt)} · {e.venue} · {e._count.attendances} going</div>
                </div>
                <div className="flex gap-1.5">
                  <Button href={`/dashboard/${e.slug}`} size="sm" variant="secondary"><BarChart3 size={14} /> Dashboard</Button>
                  <Button href={`/e/${e.slug}/poster`} size="sm" variant="ghost"><QrCode size={14} /></Button>
                  <Button href={`/events/${e.slug}/edit`} size="sm" variant="ghost"><Pencil size={14} /></Button>
                </div>
              </li>
            ); })}
          </ul>
        )}
      </div>
    </Shell>
  );
}
