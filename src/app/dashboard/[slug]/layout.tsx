import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireOrganizer } from "@/lib/dashboard";
import { Shell } from "@/components/nav/shell";
import { DashboardTabs } from "@/components/dashboard/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FlashToast } from "@/components/event/toasts";
import { eventPhase, formatEventDate } from "@/lib/utils";
import { ExternalLink, Pencil, QrCode } from "lucide-react";

export default async function DashboardLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event } = await requireOrganizer(slug);
  const phase = eventPhase(event.startsAt, event.endsAt);
  return (
    <Shell wide>
      <Suspense><FlashToast /></Suspense>
      <div className="no-print mb-6 flex flex-wrap items-center gap-4">
        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-2xl"><Image src={event.coverImage} alt="" fill sizes="120px" className="object-cover" /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><span className="text-[12px] font-medium uppercase tracking-wide text-tertiary">Organizer dashboard</span>{phase === "live" && <Badge tone="red" size="xs" className="live-dot">Live</Badge>}{!event.isPublished && <Badge size="xs">Unlisted</Badge>}</div>
          <h1 className="truncate font-display text-[30px] font-extrabold tracking-[-0.04em]">{event.title}</h1>
          <div className="text-[13px] text-secondary">{formatEventDate(event.startsAt, event.endsAt)} · {event.venue}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button href={`/e/${slug}`} variant="secondary" size="sm"><ExternalLink size={14} /> Invite page</Button>
          <Button href={`/e/${slug}/poster`} variant="secondary" size="sm"><QrCode size={14} /> QR poster</Button>
          <Button href={`/events/${slug}/edit`} variant="secondary" size="sm"><Pencil size={14} /> Edit</Button>
        </div>
      </div>
      <div className="no-print"><DashboardTabs slug={slug} /></div>
      <div className="mt-6 print:mt-0">{children}</div>
      <p className="no-print mt-10 text-[12px] text-tertiary">Scan a guest&apos;s pass to check them in. <Link href={`/e/${slug}/guests`} className="underline">See the event as a guest</Link>.</p>
    </Shell>
  );
}
