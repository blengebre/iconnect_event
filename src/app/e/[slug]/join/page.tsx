import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { getEventContext } from "@/lib/events";
import { requireOnboardedUser } from "@/lib/auth";
import { formatEventDate, parseList } from "@/lib/utils";
import { db } from "@/lib/db";
import { parseAnswers, parseJoinQuestions, parseSO } from "@/lib/constants";
import { JoinForm } from "@/components/event/join-form";
import { Logo } from "@/components/nav/logo";
import { Avatar } from "@/components/ui/avatar";
import { CalendarDays, MapPin } from "lucide-react";

export const metadata = { title: "Join event" };

export default async function JoinPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ edit?: string }> }) {
  const { slug } = await params;
  const editing = (await searchParams).edit === "1";
  const user = await requireOnboardedUser(`/e/${slug}/join`);
  const ctx = await getEventContext(slug);
  if (!ctx || !ctx.event.isPublished) notFound();
  const { event, attendance } = ctx;
  if (ctx.isOrganizer || (attendance && !editing)) redirect(`/e/${slug}`);
  const full = Boolean(event.capacity && event._count.attendances >= event.capacity);
  if (event.endsAt < new Date() || (full && !attendance)) redirect(`/e/${slug}`);
  const hasAgenda = (await db.agendaItem.count({ where: { eventId: event.id } })) > 0;
  const profileSeek = parseSO(user.seeking), profileOffer = parseSO(user.offering);
  const initial = {
    goals: parseList(attendance?.goals),
    intent: attendance?.intent ?? "",
    seeking: attendance?.seeking ? parseSO(attendance.seeking) : profileSeek,
    offering: attendance?.offering ? parseSO(attendance.offering) : profileOffer,
    profileEmpty: !profileSeek.length && !profileOffer.length,
    goalTarget: attendance?.goalTarget ?? null,
    question: attendance?.question ?? "",
    answers: parseAnswers(attendance?.answers),
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1fr]">
      <div className="relative hidden overflow-hidden lg:sticky lg:top-0 lg:block lg:h-dvh">
        <Image src={event.coverImage} alt="" fill priority className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <h2 className="text-[34px] font-semibold leading-tight tracking-tight">{event.title}</h2>
          <div className="mt-3 space-y-1 text-[15px] text-white/85">
            <div className="flex items-center gap-2"><CalendarDays size={16} /> {formatEventDate(event.startsAt, event.endsAt)}</div>
            <div className="flex items-center gap-2"><MapPin size={16} /> {event.venue}, {event.city}</div>
          </div>
        </div>
      </div>
      <div className="flex flex-col px-6 py-6 sm:px-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center py-10">
          <div className="mb-6 flex items-center gap-3">
            <Avatar name={user.name} src={user.image} size={44} />
            <div><div className="text-[15px] font-semibold">{user.name}</div><div className="text-[13px] text-secondary">{user.headline || user.email}</div></div>
          </div>
          <h1 className="font-display text-[28px] font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-[36px]">{editing ? "Your answers for" : "Joining"} {event.title}</h1>
          <p className="mt-2 text-[15px] text-secondary">A minute now means the right introductions later. Everything is optional.</p>
          <JoinForm slug={slug} questions={parseJoinQuestions(event.questions)} initial={initial} editing={editing} hasAgenda={hasAgenda} />
        </div>
      </div>
    </div>
  );
}
