import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { getEventContext } from "@/lib/events";
import { qrDataUrl } from "@/lib/qr";
import { appUrl } from "@/lib/utils";
import { Wordmark } from "@/components/nav/logo";
import { PrintBar } from "@/components/event/print-bar";
import { format } from "date-fns";

export const metadata = { title: "QR poster" };

export default async function PosterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.isOrganizer) redirect(`/e/${slug}`);
  const { event } = ctx;
  const url = appUrl(`/e/${slug}`);
  const qr = await qrDataUrl(url, 1024);
  const pretty = url.replace(/^https?:\/\//, "");
  const sameDay = event.startsAt.toDateString() === event.endsAt.toDateString();

  return (
    <div className="min-h-dvh bg-sunken print:bg-white">
      <PrintBar slug={slug} url={url} />
      <div className="p-3 sm:p-8 print:p-0">
        {/* Page 1: poster */}
        <section className="paper sheet flex flex-col rounded-md shadow-lg" style={{ padding: "14mm" }}>
          {/* inner hairline frame */}
          <div className="pointer-events-none absolute inset-[8mm] border hairline" />
          <header className="flex items-center justify-between">
            <span className="smallcaps" style={{ color: "var(--ink-2)" }}>You are invited</span>
            <Wordmark tone="ink" size="sm" />
          </header>

          <div className="relative mt-[8mm] h-[78mm] overflow-hidden" style={{ border: "1px solid var(--ink)" }}>
            <Image src={event.coverImage} alt="" fill priority sizes="800px" className="object-cover" />
          </div>

          <h1 className="mt-[9mm] font-display text-[40px] leading-[1.02] tracking-[-0.02em]" style={{ fontWeight: 500 }}>{event.title}</h1>
          {event.tagline && <p className="mt-[3mm] font-display text-[18px] italic leading-snug" style={{ color: "var(--ink-2)", fontWeight: 400 }}>{event.tagline}</p>}

          <div className="mt-[7mm] grid grid-cols-2 gap-[8mm] border-t hairline pt-[5mm]">
            <div>
              <div className="smallcaps" style={{ color: "var(--ink-3)" }}>Date &amp; time</div>
              <div className="mt-[2mm] text-[14px] leading-snug">{format(event.startsAt, "EEEE, d MMMM yyyy")}<br />{format(event.startsAt, "h:mm a")} – {sameDay ? format(event.endsAt, "h:mm a") : format(event.endsAt, "d MMM, h:mm a")}</div>
            </div>
            <div>
              <div className="smallcaps" style={{ color: "var(--ink-3)" }}>Venue</div>
              <div className="mt-[2mm] text-[14px] leading-snug">{event.venue}<br />{[event.address, event.city].filter(Boolean).join(", ")}</div>
            </div>
          </div>

          <div className="mt-auto grid grid-cols-[1fr_auto] items-end gap-[10mm] border-t hairline pt-[7mm]">
            <div>
              <div className="font-display text-[24px] leading-tight" style={{ fontWeight: 500 }}>Scan to join</div>
              <p className="mt-[2mm] max-w-[80mm] text-[12.5px] leading-relaxed" style={{ color: "var(--ink-2)" }}>See who&apos;s here. Meet the right people.</p>
              <div className="mt-[4mm] font-mono text-[10px] tracking-wide" style={{ color: "var(--ink-3)" }}>{pretty}</div>
            </div>
            <div className="qr-frame"><Image src={qr} alt="QR code" width={300} height={300} className="h-[64mm] w-[64mm]" unoptimized /></div>
          </div>
        </section>

      </div>
    </div>
  );
}
