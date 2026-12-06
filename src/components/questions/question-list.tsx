"use client";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { ArrowBigUp, CheckCircle2, HandHelping, Target, Trash2, Mic, MonitorPlay, Eye, EyeOff, Pin } from "lucide-react";
import { toggleVote, offerHelp, deleteQuestion, moderateQuestion } from "@/actions/questions";
import { Avatar, AvatarStack } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export type QItem = {
  id: string; body: string; kind: string; createdAt: string; answered: boolean; pinned: boolean; hidden: boolean; anonymous: boolean;
  author: { id: string; name: string; image: string | null; headline: string | null };
  agendaItem: { title: string; speaker: string | null } | null;
  votes: number; voted: boolean; mine: boolean; sharp: boolean; helperCount: number; helpers: Array<{ id: string; name: string; image: string | null }>;
  ago: string;
};

function VoteButton({ q, disabled }: { q: QItem; disabled?: boolean }) {
  const [, start] = useTransition();
  const [opt, setOpt] = useOptimistic<{ votes: number; voted: boolean }, void>({ votes: q.votes, voted: q.voted }, (s) => ({ votes: s.votes + (s.voted ? -1 : 1), voted: !s.voted }));
  return (
    <button type="button" disabled={disabled || q.mine} title={q.mine ? "Your question" : opt.voted ? "Remove upvote" : "Upvote"}
      onClick={() => start(async () => { setOpt(); await toggleVote(q.id); })}
      className={cn("flex w-14 shrink-0 flex-col items-center rounded-2xl border py-2 transition active:scale-95",
        opt.voted ? "border-accent bg-accent text-white" : "border-separator-strong bg-elevated hover:border-fg", (disabled || q.mine) && "cursor-default opacity-80 hover:border-separator-strong")}>
      <ArrowBigUp size={20} className={cn(opt.voted && "fill-white")} />
      <span className="numeral text-[17px] leading-none tabular-nums">{opt.votes}</span>
    </button>
  );
}

export function QuestionList({ questions, slug, organizer, viewerIsHost }: { questions: QItem[]; slug: string; organizer?: boolean; viewerIsHost?: boolean }) {
  const [pending, start] = useTransition();
  if (!questions.length) return null;
  return (
    <ul className="space-y-3">
      {questions.map((q) => (
        <li key={q.id} className={cn("rounded-3xl border bg-elevated p-4 shadow-sm transition", q.pinned ? "border-gold ring-2 ring-gold" : "border-separator", (q.answered || q.hidden) && "opacity-70")}>
          <div className="flex gap-3.5">
            {q.kind === "STAGE" && <VoteButton q={q} disabled={organizer} />}
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                {q.pinned && <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink"><MonitorPlay size={11} /> On screen</span>}
                {q.answered && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-tint px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald"><CheckCircle2 size={11} /> Answered</span>}
                {q.sharp && <span className="inline-flex items-center gap-1 rounded-full bg-gold-tint px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-yellow"><Target size={11} /> Sharp question</span>}
                {q.hidden && <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-secondary">Hidden</span>}
                {q.agendaItem && <span className="inline-flex items-center gap-1 rounded-full bg-sunken px-2 py-0.5 text-[11px] font-semibold text-secondary"><Mic size={11} /> {q.agendaItem.title}</span>}
              </div>
              <p className="text-[16px] font-semibold leading-snug">{q.body}</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12px] text-secondary">
                {q.anonymous && !organizer ? <span>Anonymous{q.mine ? " (you)" : ""}</span> : (
                  <Link href={`/u/${q.author.id}?event=${slug}`} className="inline-flex items-center gap-1.5 hover:text-fg">
                    <Avatar name={q.author.name} src={q.author.image} size={20} /> {q.author.name}{q.mine ? " (you)" : ""}{q.anonymous && organizer ? " · asked anonymously" : ""}
                  </Link>
                )}
                <span className="text-tertiary">{q.ago}</span>
                {q.kind === "ROOM" && q.helperCount > 0 && (
                  <span className="inline-flex items-center gap-1.5"><AvatarStack people={q.helpers} size={20} max={4} /> {q.helperCount} can help</span>
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {q.kind === "ROOM" && !q.mine && !organizer && (
                  <form action={offerHelp.bind(null, q.id)}>
                    <button className="inline-flex items-center gap-1.5 rounded-full bg-emerald px-3.5 py-1.5 text-[13px] font-semibold text-white hover:opacity-90"><HandHelping size={15} /> I can help</button>
                  </form>
                )}
                {organizer && q.kind === "STAGE" && !q.hidden && (
                  <button type="button" disabled={pending} onClick={() => start(async () => { await moderateQuestion(q.id, q.pinned ? "unpin" : "pin"); toast(q.pinned ? "Taken off screen" : "Now on screen"); })}
                    className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold", q.pinned ? "bg-gold text-ink" : "bg-sunken hover:bg-separator-strong")}><Pin size={13} /> {q.pinned ? "On screen" : "Put on screen"}</button>
                )}
                {organizer && !q.hidden && (
                  <button type="button" disabled={pending} onClick={() => start(async () => { await moderateQuestion(q.id, q.answered ? "unanswer" : "answer"); })}
                    className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold", q.answered ? "bg-emerald-tint text-emerald" : "bg-sunken hover:bg-separator-strong")}><CheckCircle2 size={13} /> {q.answered ? "Answered" : "Mark answered"}</button>
                )}
                {organizer && (
                  <button type="button" disabled={pending} onClick={() => start(async () => { await moderateQuestion(q.id, q.hidden ? "unhide" : "hide"); })}
                    className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-3 py-1.5 text-[12px] font-semibold hover:bg-separator-strong">{q.hidden ? <><Eye size={13} /> Show</> : <><EyeOff size={13} /> Hide</>}</button>
                )}
                {(q.mine || viewerIsHost) && !organizer && (
                  <button type="button" disabled={pending} onClick={() => { if (confirm("Delete this question?")) start(async () => { await deleteQuestion(q.id); toast("Deleted"); }); }}
                    className="ml-auto inline-flex items-center gap-1 text-[12px] text-tertiary hover:text-red"><Trash2 size={13} /> Delete</button>
                )}
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
