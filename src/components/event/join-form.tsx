"use client";
import { useActionState, useState } from "react";
import { joinEvent, type ActionState } from "@/actions/events";
import { ChipGroup } from "@/components/ui/chips";
import { Button } from "@/components/ui/button";
import { SeekOfferEditor } from "@/components/so/seek-offer-editor";
import { EVENT_GOALS, type JoinAnswers, type JoinQuestion, type SOItem } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { ArrowRight, Check, Eye, Lock, Mic, Users } from "lucide-react";

export type JoinInitial = {
  goals: string[]; intent: string; seeking: SOItem[]; offering: SOItem[]; profileEmpty: boolean;
  goalTarget: number | null; question: string; answers: JoinAnswers;
};

const TARGETS = [3, 5, 8, 12];

function Step({ n, title, sub, children }: { n: number; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-start gap-3">
        <span className="numeral flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-fg text-[14px] text-bg">{n}</span>
        <div>
          <h2 className="text-[17px] font-bold leading-tight">{title}</h2>
          {sub && <p className="mt-0.5 text-[13px] text-secondary">{sub}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function JoinForm({ slug, questions, initial, editing, hasAgenda }: { slug: string; questions: JoinQuestion[]; initial: JoinInitial; editing?: boolean; hasAgenda?: boolean }) {
  const [state, action, pending] = useActionState(joinEvent, {} as ActionState);
  const [goals, setGoals] = useState<string[]>(initial.goals);
  const [so, setSo] = useState({ seeking: initial.seeking, offering: initial.offering });
  const [target, setTarget] = useState<number | null>(initial.goalTarget ?? (editing ? null : 3));
  const [qKind, setQKind] = useState<"STAGE" | "ROOM">(hasAgenda ? "STAGE" : "ROOM");
  const [answers, setAnswers] = useState<JoinAnswers>(initial.answers);
  const setAnswer = (id: string, v: string | string[]) => setAnswers((a) => ({ ...a, [id]: v }));
  let n = 0;

  return (
    <form action={action} className="mt-8 space-y-9">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="goalTarget" value={target ?? ""} />
      <input type="hidden" name="questionKind" value={qKind} />
      <input type="hidden" name="answers" value={JSON.stringify(answers)} />

      <Step n={++n} title="What brings you here?" sub="Pick as many as you like.">
        <ChipGroup name="goals" options={EVENT_GOALS} value={goals} onChange={setGoals} />
      </Step>

      <Step n={++n} title="What are you looking for — and what can you offer?" sub="Add a specific event request or offer. We use the details to connect people with complementary needs. Prefilled from your profile; tweak it for today.">
        <SeekOfferEditor seeking={so.seeking} offering={so.offering} onChange={setSo} />
        <label className="flex items-center gap-2 text-[13px] text-secondary">
          <input type="checkbox" name="saveToProfile" defaultChecked={initial.profileEmpty} className="h-4 w-4 accent-[var(--accent)]" /> Also save to my profile
        </label>
      </Step>

      <Step n={++n} title="Success looks like…" sub="Set a target. We'll track it as you meet people today.">
        <div className="rounded-3xl bg-ink p-4 text-white">
          <div className="text-[14px] text-white/70">Meeting</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {TARGETS.map((t) => (
              <button type="button" key={t} onClick={() => setTarget(target === t ? null : t)} aria-pressed={target === t}
                className={cn("numeral flex h-12 min-w-12 items-center justify-center rounded-2xl px-3 text-[22px] transition", target === t ? "bg-gold text-ink" : "bg-white/10 hover:bg-white/20")}>{t}</button>
            ))}
            <span className="self-center pl-1 text-[15px] font-semibold">new people worth following up with</span>
          </div>
          <input name="intent" defaultValue={initial.intent} maxLength={240} className="mt-3 h-11 w-full rounded-2xl border-0 bg-white/10 px-4 text-[15px] text-white placeholder:text-white/50 focus:bg-white/15 focus:outline-none"
            placeholder="…and specifically: a technical co-founder for my logistics startup" aria-label="What would make today a win?" />
        </div>
      </Step>

      <Step n={++n} title="One question you want answered here" sub="It goes on the event's questions board. Others can upvote it — or help.">
        <div className="flex rounded-full bg-sunken p-1">
          {([["STAGE", "For the speakers", Mic], ["ROOM", "For the room", Users]] as const).map(([id, label, Icon]) => (
            <button type="button" key={id} onClick={() => setQKind(id)} aria-pressed={qKind === id}
              className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-[13px] font-semibold transition", qKind === id ? "bg-elevated shadow-sm" : "text-secondary")}><Icon size={14} /> {label}</button>
          ))}
        </div>
        <textarea name="question" defaultValue={initial.question} maxLength={280} rows={2} className="input"
          placeholder={qKind === "STAGE" ? "How are you thinking about regulation for mobile money?" : "Anyone know a good accountant for startups in Addis?"} />
      </Step>

      {questions.length > 0 && (
        <Step n={++n} title="From the host" sub="A few questions from the organizer.">
          <div className="space-y-4">
            {questions.map((q) => (
              <div key={q.id}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px] font-semibold">
                  <span>{q.label}</span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-tertiary">{q.public ? <><Eye size={11} /> On your guest card</> : <><Lock size={11} /> Only the host sees this</>}</span>
                </div>
                {q.type === "text" && <input value={(answers[q.id] as string) ?? ""} onChange={(e) => setAnswer(q.id, e.target.value.slice(0, 300))} className="input" aria-label={q.label} />}
                {q.type !== "text" && (
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((o) => {
                      const cur = answers[q.id];
                      const on = Array.isArray(cur) ? cur.includes(o) : cur === o;
                      return (
                        <button type="button" key={o} aria-pressed={on}
                          onClick={() => q.type === "single" ? setAnswer(q.id, on ? "" : o) : setAnswer(q.id, on ? (cur as string[]).filter((x) => x !== o) : [...(Array.isArray(cur) ? cur : []), o])}
                          className={cn("inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[14px] font-medium transition", on ? "border-fg bg-fg text-bg" : "border-separator-strong bg-elevated hover:border-fg")}>
                          {on && <Check size={14} />}{o}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Step>
      )}

      {state.error && <p className="text-[14px] text-red">{state.error}</p>}
      <div>
        <Button type="submit" size="lg" className="w-full" loading={pending}>{editing ? "Save answers" : "Join event"} <ArrowRight size={16} /></Button>
        <p className="mt-2 text-center text-[12px] text-tertiary">Guests see your name, photo, what you&apos;re seeking and offering, and your public answers.</p>
      </div>
    </form>
  );
}
