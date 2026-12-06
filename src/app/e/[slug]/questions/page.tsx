import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getEventContext } from "@/lib/events";
import { db } from "@/lib/db";
import { getQuestions, serializeQuestions, SHARP_VOTES } from "@/lib/questions";
import { relativeTime, cn } from "@/lib/utils";
import { Shell } from "@/components/nav/shell";
import { EventSubHeader } from "@/components/event/event-header";
import { AskForm } from "@/components/questions/ask-form";
import { QuestionList } from "@/components/questions/question-list";
import { AutoRefresh } from "@/components/questions/auto-refresh";
import { EmptyState } from "@/components/ui/card";
import { Mic, Users, MessageCircleQuestion, Target, HandHelping } from "lucide-react";

export const metadata = { title: "Questions" };

export default async function QuestionsPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { slug } = await params;
  const tab = (await searchParams).tab === "room" ? "ROOM" : "STAGE";
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(`/e/${slug}/questions`)}`);
  if (!ctx.isAttendee) redirect(`/e/${slug}`);
  const { event, user, isOrganizer } = ctx;
  const [stage, room, agenda] = await Promise.all([
    getQuestions(event.id, "STAGE", user.id),
    getQuestions(event.id, "ROOM", user.id),
    db.agendaItem.findMany({ where: { eventId: event.id }, orderBy: { startsAt: "asc" }, select: { id: true, title: true, speaker: true } }),
  ]);
  const list = tab === "STAGE" ? stage : room;

  return (
    <Shell wide>
      <AutoRefresh seconds={20} />
      <EventSubHeader event={event} isOrganizer={isOrganizer} active="questions" />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="eyebrow text-accent">Questions board</div>
              <h1 className="font-display text-[34px] font-extrabold leading-none tracking-[-0.04em]">{tab === "STAGE" ? "Ask the stage" : "Ask the room"}</h1>
            </div>
            <div className="flex rounded-full bg-sunken p-1">
              {([["STAGE", "For the stage", Mic, stage.length, ""], ["ROOM", "Ask the room", Users, room.length, "?tab=room"]] as const).map(([id, label, Icon, n, q]) => (
                <Link key={id} href={`/e/${slug}/questions${q}`} className={cn("inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition", tab === id ? "bg-fg text-bg" : "text-secondary hover:text-fg")}>
                  <Icon size={14} /> {label} <span className="opacity-60">{n}</span>
                </Link>
              ))}
            </div>
          </div>
          <AskForm slug={slug} kind={tab} agenda={agenda} />
          <div className="mt-5">
            {list.length ? (
              <QuestionList questions={serializeQuestions(list, relativeTime)} slug={slug} viewerIsHost={isOrganizer} />
            ) : (
              <EmptyState icon={<MessageCircleQuestion size={22} />} title={tab === "STAGE" ? "No questions yet" : "Nothing asked yet"}
                body={tab === "STAGE" ? "Be the first — good questions get upvoted to the top and shown on screen." : "Need a recommendation, an intro or a hand? Ask the room."} />
            )}
          </div>
        </div>
        <aside className="space-y-3 lg:sticky lg:top-36 lg:self-start">
          <div className="rounded-3xl bg-ink p-5 text-white">
            <div className="eyebrow text-gold">How it works</div>
            <ul className="mt-3 space-y-3 text-[14px] text-white/85">
              <li className="flex gap-2.5"><Mic size={17} className="mt-0.5 shrink-0 text-gold" /> <span><b className="text-white">For the stage</b> — upvote the questions you want answered. The host puts the top ones on screen.</span></li>
              <li className="flex gap-2.5"><Target size={17} className="mt-0.5 shrink-0 text-gold" /> <span>Questions with {SHARP_VOTES}+ upvotes earn the asker the <b className="text-white">Sharp Question</b> badge.</span></li>
              <li className="flex gap-2.5"><HandHelping size={17} className="mt-0.5 shrink-0 text-gold" /> <span><b className="text-white">Ask the room</b> — tap &ldquo;I can help&rdquo; to start a chat with the asker. Helping raises your giver score.</span></li>
            </ul>
          </div>
        </aside>
      </div>
    </Shell>
  );
}
