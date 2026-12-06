import { requireOrganizer } from "@/lib/dashboard";
import { getCircleBoard } from "@/lib/circles";
import { eventPhase } from "@/lib/utils";
import { Card, EmptyState } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { CirclesBoard, type BoardCircle } from "@/components/circles/board";
import { CirclesControls, CirclesSwitch } from "@/components/circles/controls";
import { CircleDashed, Users, Sparkles, Handshake, MessageCircle } from "lucide-react";

export default async function DashboardCircles({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, attendees, user } = await requireOrganizer(slug);
  const phase = eventPhase(event.startsAt, event.endsAt);
  const guests = attendees.filter((a) => a.userId !== user.id).length;

  if (!event.circlesEnabled) {
    return (
      <div className="max-w-3xl">
        <Header />
        <Card className="mt-5 p-6 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-3">
            {[
              [Users, "Small groups, matched", "Guests are put in circles of 4–6 people who can help each other. Colleagues are kept apart."],
              [Handshake, "A place and a goal", "Each circle gets a meeting place. The goal: everyone in the circle meets everyone else."],
              [MessageCircle, "Their own chat", "Each circle has a group chat that works before, during and after the event."],
            ].map(([Icon, title, body]) => { const I = Icon as typeof Users; return (
              <div key={title as string}>
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent-tint text-accent"><I size={18} /></span>
                <h3 className="mt-3 text-[15px] font-bold">{title as string}</h3>
                <p className="mt-1 text-[14px] text-secondary">{body as string}</p>
              </div>
            ); })}
          </div>
          <div className="mt-7 border-t border-separator pt-6">
            <CirclesSwitch eventId={event.id} size={event.circleSize} guests={guests} />
            <p className="mt-3 text-[13px] text-tertiary">Guests who join later are seated automatically. You can move people, lock them in place, and remake the circles whenever you like.</p>
          </div>
        </Card>
      </div>
    );
  }

  const board = await getCircleBoard(event);
  const seated = board.circles.reduce((s, c) => s + c.members.length, 0);
  const pairs = board.circles.reduce((s, c) => ({ done: s.done + c.pairs.done, total: s.total + c.pairs.total }), { done: 0, total: 0 });
  const fitAvg = board.circles.length ? Math.round(board.circles.reduce((s, c) => s + c.fit * c.members.length, 0) / Math.max(1, seated)) : 0;
  const full = board.circles.filter((c) => c.pairs.total > 0 && c.pairs.done === c.pairs.total).length;
  const circles: BoardCircle[] = board.circles.map((c) => ({
    id: c.id, name: c.name, spot: c.spot, fit: c.fit, messages: c.messages, pairs: c.pairs, best: c.best,
    members: c.members.map((m) => ({
      userId: m.userId, locked: m.locked, name: m.attendee.user.name, image: m.attendee.user.image ?? null,
      subtitle: m.attendee.user.headline || [m.attendee.user.title, m.attendee.user.company].filter(Boolean).join(" · "),
      status: m.attendee.user.status, checkedIn: Boolean(m.attendee.checkedInAt),
    })),
  }));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Header />
        <CirclesControls eventId={event.id} size={event.circleSize} unplaced={board.unplaced.length} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Circles" value={board.circles.length} hint={`${event.circleSize} people each`} />
        <Stat label="Guests seated" value={`${seated}/${board.guests}`} hint={board.unplaced.length ? `${board.unplaced.length} waiting for a seat` : "Everyone has a circle"} />
        <Stat label="Average fit" value={`${fitAvg}%`} hint="How well circle-mates match" />
        <Stat label="Pairs met" value={pairs.total ? `${Math.round((pairs.done / pairs.total) * 100)}%` : "—"} hint={full ? `${full} full ${full === 1 ? "circle" : "circles"}` : `${pairs.done} of ${pairs.total} pairs`} />
      </div>

      {board.unplaced.length > 0 && (
        <Card className="mt-4 flex flex-wrap items-center gap-3 p-4">
          <div className="flex -space-x-2">{board.unplaced.slice(0, 5).map((a) => <Avatar key={a.userId} name={a.user.name} src={a.user.image} size={30} className="ring-2 ring-elevated" />)}</div>
          <p className="text-[14px] text-secondary"><b className="font-semibold text-fg">{board.unplaced.length} new {board.unplaced.length === 1 ? "guest" : "guests"}</b> joined after the circles were made. They&apos;re seated when they open the event page, or seat them now.</p>
        </Card>
      )}

      <div className="mt-6">
        {circles.length === 0 ? (
          <EmptyState icon={<CircleDashed size={22} />} title="No circles yet" body={guests ? "Remake circles to group your guests." : "Circles are made as soon as guests join."} />
        ) : (
          <CirclesBoard eventId={event.id} slug={slug} circles={circles} phase={phase} />
        )}
      </div>
      <p className="mt-4 flex items-center gap-1.5 text-[13px] text-tertiary"><Sparkles size={13} /> Drag people between circles, or use “Move to…”. Anyone you move is locked there, so remaking circles leaves them alone.</p>
    </div>
  );
}

function Header() {
  return (
    <div>
      <h2 className="flex items-center gap-2 font-display text-[26px] font-extrabold tracking-[-0.04em]"><CircleDashed size={20} className="text-accent" /> Circles</h2>
      <p className="text-[14px] text-secondary">Match guests into small groups that meet each other.</p>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint: string }) {
  return (
    <Card className="p-4">
      <div className="text-[12px] font-semibold uppercase tracking-wide text-tertiary">{label}</div>
      <div className="numeral mt-1 text-[28px] leading-none">{value}</div>
      <div className="mt-1.5 truncate text-[12px] text-secondary">{hint}</div>
    </Card>
  );
}
