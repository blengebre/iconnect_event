import { notFound, redirect } from "next/navigation";
import { getEventContext, getAttendees } from "@/lib/events";
import { Shell } from "@/components/nav/shell";
import { EventSubHeader } from "@/components/event/event-header";
import { GuestList } from "@/components/event/guest-list";
import { parseList } from "@/lib/utils";
import { SO_ANSWERS, answerText, parseAnswers, parseJoinQuestions, parseSO } from "@/lib/constants";

export const metadata = { title: "Guests" };

export default async function GuestsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ctx = await getEventContext(slug);
  if (!ctx) notFound();
  if (!ctx.user) redirect(`/login?next=${encodeURIComponent(`/e/${slug}/guests`)}`);
  if (!ctx.isAttendee) redirect(`/e/${slug}`);
  const attendees = await getAttendees(ctx.event.id);
  const publicQs = parseJoinQuestions(ctx.event.questions).filter((q) => q.public);
  const myAtt = attendees.find((a) => a.userId === ctx.user!.id) ?? ctx.attendance;
  const mySeek = parseSO(myAtt?.seeking ?? ctx.user.seeking), myOffer = parseSO(myAtt?.offering ?? ctx.user.offering);
  // Categories of offers that would answer what I'm seeking, and seeks I could answer.
  const helpfulOffers = [...new Set(mySeek.flatMap((s) => SO_ANSWERS[s.c] ?? [s.c]))];
  const seeksICanAnswer = Object.entries(SO_ANSWERS).filter(([, offers]) => myOffer.some((o) => offers.includes(o.c))).map(([seek]) => seek);
  const guests = attendees.map((a) => ({
    id: a.userId, name: a.user.name, image: a.user.image, headline: a.user.headline, title: a.user.title, company: a.user.company, city: a.user.city,
    status: a.user.status, roles: a.user.roles, interests: a.user.interests, industry: a.user.industry, intent: a.intent, goals: parseList(a.goals),
    checkedIn: Boolean(a.checkedInAt), joinedAt: a.joinedAt.toISOString(), isOrganizer: a.userId === ctx.event.organizerId,
    seeking: parseSO(a.seeking ?? a.user.seeking), offering: parseSO(a.offering ?? a.user.offering),
    publicAnswers: publicQs.map((q) => ({ label: q.label, answer: answerText(parseAnswers(a.answers)[q.id]) })).filter((x) => x.answer),
  }));
  return (
    <Shell wide>
      <EventSubHeader event={ctx.event} isOrganizer={ctx.isOrganizer} active="guests" />
      <GuestList guests={guests} slug={slug} meId={ctx.user.id} myInterests={parseList(ctx.user.interests)} helpfulOffers={helpfulOffers} seeksICanAnswer={seeksICanAnswer} />
    </Shell>
  );
}
