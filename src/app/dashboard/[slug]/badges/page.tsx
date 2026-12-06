import Image from "next/image";
import { requireOrganizer } from "@/lib/dashboard";
import { qrDataUrl } from "@/lib/qr";
import { appUrl, parseList } from "@/lib/utils";
import { lookingForLabel, statusLabel } from "@/lib/constants";
import { Wordmark } from "@/components/nav/logo";
import { PrintButton } from "@/components/print-button";
import { format } from "date-fns";

const PER_PAGE = 10;

export default async function DashboardBadges({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, attendees } = await requireOrganizer(slug);
  const sorted = [...attendees].sort((a, b) => a.user.name.localeCompare(b.user.name));
  const qrs = await Promise.all(sorted.map((a) => qrDataUrl(appUrl(`/checkin/${a.passCode}`), 256)));
  const pages: number[][] = [];
  for (let i = 0; i < sorted.length; i += PER_PAGE) pages.push(sorted.slice(i, i + PER_PAGE).map((_, j) => i + j));

  return (
    <div>
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[26px] font-extrabold tracking-[-0.04em]">Name badges</h2>
          <p className="text-[14px] text-secondary">{sorted.length} badges · 90 × 55 mm · {PER_PAGE} per A4 sheet. Each badge carries the guest&apos;s check-in QR, so scanning a badge checks them in.</p>
        </div>
        <PrintButton label="Print badges" variant="primary" size="md" />
      </div>

      <div className="space-y-8 print:space-y-0">
        {pages.map((idxs, p) => (
          <section key={p} className="paper sheet print-page rounded-md shadow-md" style={{ padding: "10mm 10mm" }}>
            <div className="no-print absolute right-[10mm] top-[3mm] smallcaps" style={{ color: "var(--ink-3)", fontSize: 7 }}>Sheet {p + 1} of {pages.length}</div>
            <div className="grid grid-cols-2 justify-between" style={{ columnGap: "10mm", rowGap: "0.4mm" }}>
              {idxs.map((i) => {
                const a = sorted[i];
                const roles = parseList(a.user.roles).slice(0, 2);
                const wants = parseList(a.user.lookingFor).slice(0, 2).map((l) => lookingForLabel(l).toLowerCase());
                const isHost = a.userId === event.organizerId;
                const status = a.user.status !== "NETWORKING" ? statusLabel(a.user.status) : null;
                return (
                  <article key={a.id} className="relative flex flex-col justify-between bg-[#fffdf9]" style={{ width: "90mm", height: "55mm", padding: "5mm 5mm 4.5mm 6.5mm", border: "1px solid var(--rule)", breakInside: "avoid" }}>
                    <span className="absolute bottom-0 left-0 top-0" style={{ width: "1.6mm", background: "var(--terra)" }} />
                    <header className="flex items-start justify-between gap-2">
                      <div className="smallcaps truncate" style={{ color: "var(--ink-3)", fontSize: 7, maxWidth: "52mm" }}>{event.title}</div>
                      {(isHost || status) && <span className="smallcaps shrink-0 rounded-sm px-[1.6mm] py-[0.8mm]" style={{ background: isHost ? "var(--terra)" : "var(--ink)", color: "#fff", fontSize: 6.5, letterSpacing: "0.2em" }}>{isHost ? "Host" : status}</span>}
                    </header>
                    <div className="flex items-end justify-between gap-[3mm]">
                      <div className="min-w-0">
                        <div className="truncate font-display leading-[1.05]" style={{ fontSize: a.user.name.length > 18 ? 20 : 24, fontWeight: 500 }}>{a.user.name}</div>
                        <div className="mt-[1.2mm] truncate text-[10.5px]" style={{ color: "var(--ink-2)" }}>{[a.user.title, a.user.company].filter(Boolean).join(" · ") || a.user.headline}</div>
                      </div>
                      <Image src={qrs[i]} alt="" width={90} height={90} className="shrink-0" style={{ width: "17mm", height: "17mm" }} unoptimized />
                    </div>
                    <footer className="flex items-center justify-between gap-2 border-t pt-[2mm] hairline">
                      <div className="smallcaps truncate" style={{ color: "var(--ink-2)", fontSize: 6.5, letterSpacing: "0.2em" }}>{roles.join("  ·  ") || "Guest"}</div>
                      <div className="truncate text-right text-[8.5px] italic" style={{ color: "var(--ink-3)", fontFamily: "var(--font-display)" }}>{wants.length ? `wants to meet ${wants.join(" & ")}` : format(event.startsAt, "d MMM yyyy")}</div>
                    </footer>
                  </article>
                );
              })}
            </div>
            <div className="absolute bottom-[4mm] left-[10mm] right-[10mm] flex items-center justify-between" style={{ color: "var(--ink-3)" }}>
              <Wordmark tone="ink" size="sm" className="opacity-60" />
              <span className="smallcaps" style={{ fontSize: 7 }}>{format(event.startsAt, "d MMMM yyyy")} · {event.venue}</span>
            </div>
          </section>
        ))}
        {sorted.length === 0 && <p className="text-[14px] text-secondary">No guests yet.</p>}
      </div>
    </div>
  );
}
