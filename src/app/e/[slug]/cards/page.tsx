import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { getEventContext } from "@/lib/events";
import { getCircleBoard } from "@/lib/circles";
import { qrDataUrl } from "@/lib/qr";
import { appUrl, firstName } from "@/lib/utils";
import { Wordmark } from "@/components/nav/logo";
import { PrintBar } from "@/components/event/print-bar";
import { EmptyState } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CircleDashed } from "lucide-react";

export const metadata = { title: "Table cards" };

const STARTERS = [
  "What brought you here tonight — and who would make it worth it?",
  "What are you working on that you'd love a second opinion on?",
  "Who's one person you'd like an intro to this month?",
  "What's something you could help anyone at this table with?",
  "What's the best thing that happened in your work this year?",
  "If this circle could solve one problem for you tonight, what would it be?",
];

/** One card per circle for the current round, two to an A4 page: cut along the line and stand them on the tables. */
export default async function TableCardsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(`/e/${slug}/cards`)}`);
  if (!ctx.isOrganizer) redirect(`/e/${slug}`);
  const { event } = ctx;
  const circleUrl = appUrl(`/e/${slug}/circle`);
  const [board, qr] = await Promise.all([event.circlesEnabled ? getCircleBoard(event) : null, qrDataUrl(circleUrl, 600)]);
  const circles = board?.circles.filter((c) => c.members.length > 0) ?? [];
  const pages: (typeof circles)[] = [];
  for (let i = 0; i < circles.length; i += 2) pages.push(circles.slice(i, i + 2));

  return (
    <div className="min-h-dvh bg-sunken print:bg-white">
      <PrintBar slug={slug} url={circleUrl} label={`Print ${circles.length} ${circles.length === 1 ? "card" : "cards"}`} back={`/dashboard/${slug}/circles`} qr={false} />
      {circles.length === 0 ? (
        <div className="mx-auto max-w-xl p-8">
          <EmptyState icon={<CircleDashed size={22} />} title="No circles to print" body="Turn circles on and seat your guests first." action={<Button href={`/dashboard/${slug}/circles`}>Open circles</Button>} />
        </div>
      ) : (
        <div className="space-y-6 p-3 sm:p-8 print:space-y-0 print:p-0">
          {pages.map((pair, p) => (
            <section key={p} className="paper sheet print-page flex flex-col rounded-md shadow-lg">
              {pair.map((c, i) => (
                <article key={c.id} data-table-card={c.name} className={i === 0 && pair.length > 1 ? "relative flex h-[148.5mm] flex-col border-b border-dashed hairline" : "relative flex h-[148.5mm] flex-col"} style={{ padding: "12mm 14mm" }}>
                  <header className="flex items-center justify-between">
                    <span className="smallcaps" style={{ color: "var(--ink-2)" }}>{event.title} · Round {event.circleRound}</span>
                    <Wordmark tone="ink" size="sm" />
                  </header>
                  <div className="mt-[6mm] grid flex-1 grid-cols-[1fr_auto] gap-[10mm]">
                    <div className="min-w-0">
                      <div className="smallcaps" style={{ color: "var(--terra)" }}>Circle</div>
                      <h1 className="mt-[1mm] font-display text-[54px] leading-[0.95] tracking-[-0.03em]" style={{ fontWeight: 600 }}>{c.name}</h1>
                      {c.spot && <p className="mt-[2mm] text-[15px]" style={{ color: "var(--ink-2)" }}>Meet at {c.spot}</p>}
                      <ul className="mt-[6mm] grid grid-cols-2 gap-x-[6mm] gap-y-[2.5mm]">
                        {c.members.map((m) => (
                          <li key={m.userId} className="min-w-0">
                            <div className="truncate text-[14px] font-semibold">{firstName(m.attendee.user.name)}</div>
                            <div className="truncate text-[10.5px]" style={{ color: "var(--ink-3)" }}>{m.attendee.user.headline || [m.attendee.user.title, m.attendee.user.company].filter(Boolean).join(" · ")}</div>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex w-[46mm] flex-col items-center text-center">
                      <div className="qr-frame"><Image src={qr} alt="" width={200} height={200} unoptimized className="h-[34mm] w-[34mm]" /></div>
                      <p className="mt-[3mm] text-[10.5px] leading-snug" style={{ color: "var(--ink-2)" }}>Scan for your circle, its chat and the room challenges</p>
                    </div>
                  </div>
                  <footer className="mt-[5mm] grid grid-cols-2 gap-[8mm] border-t hairline pt-[4mm] text-[12px] leading-snug">
                    <div><div className="smallcaps" style={{ color: "var(--ink-3)" }}>Your goal</div><p className="mt-[1.5mm]">Everyone meets everyone. Tap “I met” in the app after each conversation.</p></div>
                    <div><div className="smallcaps" style={{ color: "var(--ink-3)" }}>Start here</div><p className="mt-[1.5mm] font-display italic" style={{ fontWeight: 400 }}>{STARTERS[(c.position - 1) % STARTERS.length]}</p></div>
                  </footer>
                </article>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
