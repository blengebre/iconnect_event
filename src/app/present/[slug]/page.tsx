import { notFound, redirect } from "next/navigation";
import { getEventContext } from "@/lib/events";
import { getQuestions } from "@/lib/questions";
import { qrSvg } from "@/lib/qr";
import { appUrl } from "@/lib/utils";
import { AutoRefresh } from "@/components/questions/auto-refresh";
import { ArrowBigUp, Mic } from "lucide-react";

export const metadata = { title: "Presenter view" };

export default async function PresentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(`/present/${slug}`)}`);
  if (!ctx.isOrganizer) redirect(`/e/${slug}/questions`);
  const qs = (await getQuestions(ctx.event.id, "STAGE")).filter((q) => !q.answeredAt);
  const current = qs.find((q) => q.pinned) ?? null;
  const next = qs.filter((q) => q.id !== current?.id).slice(0, 5);
  const svg = await qrSvg(appUrl(`/e/${slug}/questions`));

  return (
    <div className="dark flex min-h-dvh flex-col bg-[#0c0c0d] p-8 text-white sm:p-12">
      <AutoRefresh seconds={5} />
      <div className="flex items-start justify-between gap-8">
        <div>
          <div className="tricolor mb-3 h-1.5 w-24 rounded-full" />
          <div className="eyebrow text-white/60">Questions · {ctx.event.title}</div>
        </div>
        <div className="flex items-center gap-4 rounded-3xl bg-white p-3 pr-5 text-[#121110]">
          <div className="h-24 w-24" dangerouslySetInnerHTML={{ __html: svg }} />
          <div className="max-w-[180px] text-[15px] font-bold leading-tight">Scan to ask &amp; upvote</div>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center py-10">
        {current ? (
          <div>
            <div className="mb-5 flex flex-wrap items-center gap-3 text-[18px] text-white/70">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-[14px] font-bold uppercase tracking-wide text-[#121110]">Now answering</span>
              {current.agendaItem && <span className="inline-flex items-center gap-1.5"><Mic size={18} /> {current.agendaItem.title}</span>}
            </div>
            <p className="font-display text-[clamp(36px,5.5vw,84px)] font-extrabold leading-[1.02] tracking-[-0.04em]">{current.body}</p>
            <div className="mt-6 flex items-center gap-4 text-[20px] text-white/70">
              <span className="inline-flex items-center gap-1.5 text-gold"><ArrowBigUp size={26} className="fill-gold" /> <span className="numeral">{current.votes}</span></span>
              <span>{current.anonymous ? "Anonymous" : current.author.name}</span>
            </div>
          </div>
        ) : (
          <p className="font-display text-[clamp(32px,4.5vw,64px)] font-extrabold leading-tight tracking-[-0.04em] text-white/80">
            {qs.length ? "Up next — the room's top questions." : "Got a question? Scan the code and ask."}
          </p>
        )}
      </div>

      {next.length > 0 && (
        <div>
          <div className="eyebrow mb-3 text-white/50">Up next</div>
          <ol className="grid gap-3 lg:grid-cols-2">
            {next.map((q) => (
              <li key={q.id} className="flex items-start gap-4 rounded-3xl bg-white/[0.06] p-4">
                <span className="numeral flex w-12 shrink-0 flex-col items-center text-[24px] text-gold"><ArrowBigUp size={20} />{q.votes}</span>
                <span className="text-[20px] font-semibold leading-snug">{q.body}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
