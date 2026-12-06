import { requireOrganizer } from "@/lib/dashboard";
import { getQuestions, serializeQuestions } from "@/lib/questions";
import { relativeTime } from "@/lib/utils";
import { QuestionList } from "@/components/questions/question-list";
import { AutoRefresh } from "@/components/questions/auto-refresh";
import { Button } from "@/components/ui/button";
import { Card, EmptyState } from "@/components/ui/card";
import { Stat } from "@/components/ui/misc";
import { MonitorPlay, MessageCircleQuestion, ExternalLink } from "lucide-react";

export const metadata = { title: "Questions" };

export default async function DashboardQuestions({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, user } = await requireOrganizer(slug);
  const [stage, room] = await Promise.all([getQuestions(event.id, "STAGE", user.id, true), getQuestions(event.id, "ROOM", user.id, true)]);
  const answered = stage.filter((q) => q.answeredAt).length;
  const votes = stage.reduce((n, q) => n + q.votes, 0);
  const helped = room.filter((q) => q.helperCount > 0).length;

  return (
    <div className="space-y-8">
      <AutoRefresh seconds={10} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Stage questions" value={stage.length} fill="ink" />
        <Stat label="Upvotes" value={votes} fill="accent" />
        <Stat label="Answered" value={`${answered}/${stage.length}`} fill="emerald" />
        <Stat label="Room questions helped" value={`${helped}/${room.length}`} fill="gold" />
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">For the stage</h2>
            <p className="text-[14px] text-secondary">Ranked by upvotes. Put one on screen for the speaker, then mark it answered.</p>
          </div>
          <div className="flex gap-2">
            <Button href={`/present/${slug}`} target="_blank" variant="ink" size="sm"><MonitorPlay size={15} /> Presenter view</Button>
            <Button href={`/e/${slug}/questions`} variant="outline" size="sm"><ExternalLink size={14} /> Guest view</Button>
          </div>
        </div>
        {stage.length ? <QuestionList questions={serializeQuestions(stage, relativeTime)} slug={slug} organizer /> : (
          <EmptyState icon={<MessageCircleQuestion size={22} />} title="No questions yet" body="Guests can ask when they join, or any time from the Questions tab. Share the presenter view on the big screen to get them going." />
        )}
      </section>

      <section>
        <h2 className="font-display text-[24px] font-extrabold tracking-[-0.04em]">Asked the room</h2>
        <p className="mb-3 text-[14px] text-secondary">Peer questions. Guests tap &ldquo;I can help&rdquo; to start a conversation. Unhelped ones are good prompts for an announcement.</p>
        {room.length ? <QuestionList questions={serializeQuestions(room, relativeTime)} slug={slug} organizer /> : <Card className="p-5 text-[14px] text-secondary">No room questions yet.</Card>}
      </section>
    </div>
  );
}
