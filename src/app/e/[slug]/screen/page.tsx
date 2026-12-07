import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CheckCircle2, Handshake, Trophy } from "lucide-react";
import { getEventContext } from "@/lib/events";
import { getStandings } from "@/lib/challenges";
import { FULL_CIRCLE_BONUS, POINTS_PER_MEETING } from "@/lib/challenge-defs";
import { qrDataUrl } from "@/lib/qr";
import { appUrl, eventPhase, firstName, relativeTime } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { AutoRefresh } from "@/components/circles/auto-refresh";
import { RoundClock } from "@/components/circles/round-clock";

export const metadata = { title: "Live screen" };

/**
 * For a projector or TV at the venue: circle standings, top connectors, meetings so far and the
 * round clock, refreshed every 10 seconds. Host only (it lists guests by name).
 */
export default async function ScreenPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(`/e/${slug}/screen`)}`);
  if (!ctx.isOrganizer) redirect(`/e/${slug}`);
  const { event } = ctx;
  const phase = eventPhase(event.startsAt, event.endsAt);
  const s = await getStandings(event);
  const url = appUrl(`/e/${slug}`);
  const qr = await qrDataUrl(url, 400);
  const top = s.circles.slice(0, 8);
  const max = Math.max(1, ...top.map((c) => c.score));

  return (
    <div data-screen className="flex h-dvh min-h-[600px] flex-col overflow-hidden bg-[#0f0d0c] px-[3vw] py-[2vw] text-white" style={{ fontSize: "clamp(14px, 1.15vw, 26px)" }}>
      <AutoRefresh every={10000} />
      <header className="flex items-start justify-between gap-8">
        <div className="min-w-0">
          <div className="flex items-center gap-3 text-[0.8em] font-bold uppercase tracking-[0.16em] text-white/55">
            {phase === "live" && <span className="live-dot rounded-full bg-[#d93a24] px-2.5 py-0.5 text-white">Live</span>}
            <span>Circles · Round {event.circleRound}</span>
          </div>
          <h1 className="mt-2 truncate font-display text-[2.6em] font-extrabold leading-none tracking-[-0.04em]">{event.title}</h1>
        </div>
        <div className="shrink-0 text-right">
          <RoundClock endsAt={event.circleRoundEndsAt?.toISOString() ?? null} suffix="" done="Time's up!" className="numeral block text-[4.2em] font-extrabold leading-none" />
          {event.circleRoundEndsAt && <div className="mt-1 text-[0.8em] font-semibold uppercase tracking-[0.14em] text-white/55">left in this round</div>}
        </div>
      </header>

      <main className="mt-[1.5vw] grid min-h-0 flex-1 gap-[2vw] lg:grid-cols-[1.65fr_1fr]">
        <section aria-label="Circle standings" className="min-h-0 min-w-0 overflow-hidden">
          <h2 className="flex items-center gap-2 text-[1em] font-bold uppercase tracking-[0.14em] text-white/55"><Trophy className="h-[1.1em] w-[1.1em] text-[#f0b429]" /> Circle standings</h2>
          {top.length === 0 ? (
            <p className="mt-6 text-[1.3em] text-white/60">Standings appear as soon as circles are made.</p>
          ) : (
            <ol className="mt-[0.8vw] space-y-[0.5vw]">
              {top.map((c) => (
                <li key={c.id} data-standing={c.name} className="relative overflow-hidden rounded-[1em] bg-white/[0.06] px-[1.2em] py-[0.5em]">
                  <div className="absolute inset-y-0 left-0 bg-white/[0.07]" style={{ width: `${Math.round((c.score / max) * 100)}%` }} aria-hidden />
                  <div className="relative flex items-center gap-[1em]">
                    <span className={c.rank === 1 ? "numeral w-[1.6em] text-[1.7em] font-extrabold text-[#f0b429]" : "numeral w-[1.6em] text-[1.7em] font-extrabold text-white/45"}>{c.rank}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[1.45em] font-extrabold tracking-[-0.02em]">{c.name}</span>
                        {c.complete && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#1f9d55] px-2 py-0.5 text-[0.7em] font-bold uppercase tracking-wide"><CheckCircle2 className="h-[1em] w-[1em]" /> Full circle</span>}
                      </div>
                      <div className="mt-0.5 truncate text-[0.85em] text-white/55">{[c.spot, `${c.pairs.done}/${c.pairs.total} pairs met`].filter(Boolean).join(" · ")}</div>
                    </div>
                    <div className="hidden shrink-0 -space-x-2 xl:flex">
                      {c.members.slice(0, 6).map((m) => <Avatar key={m.userId} name={m.name} src={m.image} size={34} className="ring-2 ring-[#0f0d0c]" />)}
                    </div>
                    <span className="numeral w-[3em] shrink-0 text-right text-[1.7em] font-extrabold">{c.score}</span>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <aside className="flex min-h-0 min-w-0 flex-col gap-[1.2vw]">
          <div className="grid grid-cols-2 gap-[1vw]">
            <div className="rounded-[1em] bg-white/[0.06] p-[1em]">
              <div className="numeral text-[3em] font-extrabold leading-none">{s.totals.meetings}</div>
              <div className="mt-1 flex items-center gap-1.5 text-[0.85em] font-semibold text-white/60"><Handshake className="h-[1em] w-[1em]" /> meetings so far</div>
            </div>
            <div className="rounded-[1em] bg-white/[0.06] p-[1em]">
              <div className="numeral text-[3em] font-extrabold leading-none">{s.circles.filter((c) => c.complete).length}</div>
              <div className="mt-1 flex items-center gap-1.5 text-[0.85em] font-semibold text-white/60"><CheckCircle2 className="h-[1em] w-[1em]" /> full circles</div>
            </div>
          </div>
          <section aria-label="Top connectors" className="rounded-[1em] bg-white/[0.06] p-[1em]">
            <h2 className="text-[0.85em] font-bold uppercase tracking-[0.14em] text-white/55">Top connectors</h2>
            <ol className="mt-[0.6em] space-y-[0.55em]">
              {s.players.slice(0, 5).map((p) => (
                <li key={p.userId} className="flex items-center gap-[0.7em]">
                  <span className="numeral w-[1.2em] text-[1.1em] font-extrabold text-white/45">{p.rank}</span>
                  <Avatar name={p.name} src={p.image} size={36} />
                  <span className="min-w-0 flex-1 truncate text-[1.1em] font-bold">{p.name}</span>
                  <span className="numeral text-[1.2em] font-extrabold">{p.score}</span>
                </li>
              ))}
            </ol>
          </section>
          <div className="mt-auto flex items-center gap-[1em] rounded-[1em] bg-white p-[0.9em] text-[#121110]">
            <Image src={qr} alt="QR code to join" width={200} height={200} unoptimized className="h-[7em] w-[7em] shrink-0" />
            <div className="min-w-0">
              <div className="font-display text-[1.4em] font-extrabold leading-tight tracking-[-0.03em]">Not playing yet?</div>
              <p className="mt-1 text-[0.85em] text-[#121110]/70">Scan to join, find your circle and start meeting people. +{POINTS_PER_MEETING} for everyone you meet, +{FULL_CIRCLE_BONUS} when your circle has all met.</p>
            </div>
          </div>
        </aside>
      </main>

      <footer className="mt-[1.2vw] flex items-center gap-4 overflow-hidden border-t border-white/10 pt-[1vw] text-[0.95em] text-white/70">
        <span className="shrink-0 font-bold uppercase tracking-[0.14em] text-white/45">Just met</span>
        <div className="flex min-w-0 gap-6 overflow-hidden whitespace-nowrap">
          {s.recent.length ? s.recent.map((m, i) => (
            <span key={i} className="shrink-0"><b className="font-semibold text-white">{firstName(m.a)} & {firstName(m.b)}</b> · {relativeTime(m.at)}</span>
          )) : <span>The first meetings will show here.</span>}
        </div>
        <Link href={`/dashboard/${slug}/circles`} className="ml-auto shrink-0 text-[0.8em] text-white/35 hover:text-white">Exit</Link>
      </footer>
    </div>
  );
}
