import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { getEventContext } from "@/lib/events";
import { qrDataUrl } from "@/lib/qr";
import { appUrl } from "@/lib/utils";
import { Shell } from "@/components/nav/shell";
import { EventSubHeader } from "@/components/event/event-header";
import { Avatar } from "@/components/ui/avatar";
import { Wordmark } from "@/components/nav/logo";
import { SelfCheckIn } from "@/components/event/self-checkin";
import { PrintButton } from "@/components/print-button";
import { statusLabel } from "@/lib/constants";
import { db } from "@/lib/db";
import { format } from "date-fns";
import { parseList } from "@/lib/utils";

export const metadata = { title: "My pass" };

export default async function PassPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(`/e/${slug}/pass`)}`);
  if (!ctx.isAttendee) redirect(`/e/${slug}`);
  const { user, event } = ctx;
  let attendance = ctx.attendance;
  if (!attendance) attendance = await db.attendance.create({ data: { userId: user.id, eventId: event.id, intent: "Hosting this event" } });
  const qr = await qrDataUrl(appUrl(`/checkin/${attendance.passCode}`), 600);
  const isHost = event.organizerId === user.id;
  const number = attendance.passCode.slice(-6).toUpperCase();
  const roles = parseList(user.roles).slice(0, 2);

  return (
    <Shell wide>
      <div className="no-print"><EventSubHeader event={event} isOrganizer={ctx.isOrganizer} active="pass" /></div>

      {/* Badge: 86 × 130 mm, like a lanyard badge. Prints alone, centered, on one page. */}
      <div className="print-badge-wrap flex flex-col items-center">
        <article className="paper badge relative flex flex-col overflow-hidden rounded-2xl shadow-lg print:rounded-none print:shadow-none" style={{ width: "86mm", height: "130mm", border: "1px solid var(--rule)" }}>
          {/* lanyard slot */}
          <div className="absolute left-1/2 top-[5mm] h-[3.5mm] w-[14mm] -translate-x-1/2 rounded-full" style={{ background: "var(--paper-2)", boxShadow: "inset 0 0 0 1px var(--rule)" }} />
          <span className="absolute inset-y-0 left-0" style={{ width: "2mm", background: "var(--terra)" }} />

          <header className="flex items-center justify-between px-[7mm] pt-[12mm]">
            <Wordmark tone="ink" size="sm" />
            <span className="smallcaps" style={{ color: attendance.checkedInAt ? "var(--terra)" : "var(--ink-3)", fontSize: 7.5 }}>{attendance.checkedInAt ? `Checked in ${format(attendance.checkedInAt, "h:mm a")}` : isHost ? "Host" : "Guest"}</span>
          </header>

          <div className="px-[7mm] pt-[5mm]">
            <div className="smallcaps" style={{ color: "var(--terra)", fontSize: 7.5 }}>{format(event.startsAt, "EEE d MMM yyyy")} · {format(event.startsAt, "h:mm a")}</div>
            <div className="mt-[1.5mm] line-clamp-2 font-display text-[15px] leading-[1.15]" style={{ fontWeight: 500 }}>{event.title}</div>
          </div>

          <div className="mx-[7mm] mt-[5mm] flex flex-1 items-center justify-center">
            <div className="qr-frame" style={{ padding: "3mm" }}><Image src={qr} alt="Your check-in QR code" width={260} height={260} className="h-[50mm] w-[50mm]" unoptimized /></div>
          </div>

          <div className="mx-[7mm] mt-[4mm] flex items-center gap-[3mm] border-t pt-[4mm] hairline">
            <Avatar name={user.name} src={user.image} size={44} />
            <div className="min-w-0">
              <div className="truncate font-display text-[19px] leading-tight" style={{ fontWeight: 500 }}>{user.name}</div>
              <div className="truncate text-[10.5px]" style={{ color: "var(--ink-2)" }}>{[user.title, user.company].filter(Boolean).join(" · ") || user.headline || roles.join(" · ")}</div>
            </div>
          </div>

          <footer className="mx-[7mm] mb-[5mm] mt-[3mm] flex items-center justify-between">
            <span className="smallcaps" style={{ color: user.status !== "NETWORKING" ? "var(--terra)" : "var(--ink-3)", fontSize: 7 }}>{user.status !== "NETWORKING" ? statusLabel(user.status) : roles[0] ?? "Guest"}</span>
            <span className="font-mono text-[8px] tracking-[0.2em]" style={{ color: "var(--ink-3)" }}>No. {number}</span>
          </footer>
        </article>

        <div className="no-print mt-5 flex flex-wrap items-center justify-center gap-2">
          {!attendance.checkedInAt && <SelfCheckIn passCode={attendance.passCode} slug={slug} />}
          <PrintButton label="Print badge" />
        </div>
        <p className="no-print mt-4 max-w-sm text-center text-[13px] text-tertiary">Show this at the door. The host scans it to check you in — and when you meet someone, let them scan it to confirm you met. No typing, no second tap.</p>
      </div>
    </Shell>
  );
}
