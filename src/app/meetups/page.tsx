import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell } from "@/components/nav/shell";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, EmptyState, SectionTitle } from "@/components/ui/card";
import { MeetupActions } from "@/components/meetup-actions";
import { Handshake, MapPin, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { MeetupFollowup } from "@/components/prompts";

export const metadata = { title: "Meetups" };

function hourAgo() { return new Date(Date.now() - 3600e3); }

const tone: Record<string, "yellow" | "green" | "red" | "neutral"> = { PENDING: "yellow", ACCEPTED: "green", DECLINED: "red", CANCELLED: "neutral" };

export default async function MeetupsPage() {
  const user = await requireUser("/meetups");
  const all = await db.meetupRequest.findMany({
    where: { OR: [{ fromId: user.id }, { toId: user.id }] },
    include: { from: { select: { id: true, name: true, image: true, headline: true } }, to: { select: { id: true, name: true, image: true, headline: true } }, event: { select: { slug: true, title: true } } },
    orderBy: { proposedAt: "asc" },
  });
  const nowTs = new Date();
  const followupAfter = new Date(nowTs.getTime() - 15 * 60e3);
  const incoming = all.filter((m) => m.toId === user.id && m.status === "PENDING");
  const upcoming = all.filter((m) => m.status === "ACCEPTED" && m.proposedAt >= hourAgo());
  const rest = all.filter((m) => !incoming.includes(m) && !upcoming.includes(m)).reverse();

  function Row({ m }: { m: typeof all[number] }) {
    const other = m.fromId === user.id ? m.to : m.from;
    const mine = m.fromId === user.id;
    return (
      <Card className="flex flex-wrap items-center gap-4 p-4">
        <Link href={`/u/${other.id}?event=${m.event.slug}`}><Avatar name={other.name} src={other.image} size={48} /></Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[15px]"><span className="font-semibold">{mine ? `You → ${other.name}` : `${other.name} → you`}</span><Badge tone={tone[m.status]} size="xs">{m.status.toLowerCase()}</Badge></div>
          <div className="mt-0.5 flex flex-wrap gap-x-3 text-[13px] text-secondary">
            <span className="inline-flex items-center gap-1"><Clock size={13} /> {m.proposedAt.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</span>
            <span className="inline-flex items-center gap-1"><MapPin size={13} /> {m.spot}</span>
            <Link href={`/e/${m.event.slug}`} className="hover:underline">{m.event.title}</Link>
          </div>
          {m.note && <p className="mt-1 text-[14px] text-fg/90">&ldquo;{m.note}&rdquo;</p>}
          {m.status === "ACCEPTED" && m.proposedAt < followupAfter && (mine ? m.fromMet : m.toMet) == null && <div className="mt-2 rounded-2xl bg-gold-tint px-3 py-2"><MeetupFollowup meetupId={m.id} name={other.name} spot={m.spot} /></div>}
        </div>
        <MeetupActions id={m.id} status={m.status} mine={mine} otherId={other.id} />
      </Card>
    );
  }

  return (
    <Shell>
      <div className="mx-auto max-w-2xl space-y-10">
        <div><h1 className="font-display text-[32px] font-extrabold tracking-[-0.04em] sm:text-[40px]">Meetups</h1><p className="mt-1 text-[15px] text-secondary">In-person meetups you&apos;ve proposed or been invited to.</p></div>
        {all.length === 0 && <EmptyState icon={<Handshake size={22} />} title="No meetups yet" body="Tap “Meet up” on a guest's profile." />}
        {incoming.length > 0 && <section><SectionTitle sub="Waiting for your answer">Requests for you</SectionTitle><div className={cn("space-y-3")}>{incoming.map((m) => <Row key={m.id} m={m} />)}</div></section>}
        {upcoming.length > 0 && <section><SectionTitle sub="Confirmed">Coming up</SectionTitle><div className="space-y-3">{upcoming.map((m) => <Row key={m.id} m={m} />)}</div></section>}
        {rest.length > 0 && <section><SectionTitle>Earlier</SectionTitle><div className="space-y-3">{rest.map((m) => <Row key={m.id} m={m} />)}</div></section>}
      </div>
    </Shell>
  );
}
