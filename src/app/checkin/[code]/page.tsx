import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { Shell } from "@/components/nav/shell";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge, Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckInButton } from "@/components/event/checkin-button";
import { CheckCircle2, ScanLine } from "lucide-react";
import { parseList } from "@/lib/utils";
import { ScanMet } from "@/components/scan-met";

export const metadata = { title: "Check in" };

export default async function CheckinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/checkin/${code}`)}`);
  const att = await db.attendance.findUnique({ where: { passCode: code }, include: { user: true, event: true } });
  if (!att) {
    return <Shell><div className="mx-auto max-w-md py-20 text-center"><h1 className="text-[24px] font-semibold">Pass not found</h1><p className="mt-2 text-secondary">This QR code doesn&apos;t match any guest.</p></div></Shell>;
  }
  const isOrganizer = att.event.organizerId === user.id;
  const isSelf = att.userId === user.id;
  const viewerAtt = !isOrganizer && !isSelf ? await db.attendance.findUnique({ where: { userId_eventId: { userId: user.id, eventId: att.eventId } }, select: { id: true } }) : null;
  if (viewerAtt) {
    // A fellow guest scanned this pass: that's proof you met, confirmed instantly.
    const meeting = await db.meeting.findFirst({ where: { eventId: att.eventId, status: "CONFIRMED", OR: [{ requesterId: user.id, otherId: att.userId }, { requesterId: att.userId, otherId: user.id }] }, select: { id: true } });
    return (
      <Shell>
        <div className="mx-auto max-w-md">
          <div className="mb-4 flex items-center gap-2 text-[13px] font-medium text-secondary"><ScanLine size={15} /> {att.event.title}</div>
          <Card className="p-6 text-center">
            <Avatar name={att.user.name} src={att.user.image} size={96} className="mx-auto" />
            <h1 className="mt-4 font-display text-[30px] font-extrabold tracking-[-0.04em]">{att.user.name}</h1>
            <p className="text-[15px] text-secondary">{att.user.headline || [att.user.title, att.user.company].filter(Boolean).join(" · ")}</p>
            <div className="mt-6"><ScanMet passCode={code} name={att.user.name} already={Boolean(meeting)} meetingId={meeting?.id} /></div>
            <p className="mt-4 text-[13px] text-tertiary">Scanning a pass confirms you met — no second tap needed.</p>
          </Card>
          <div className="mt-4 text-center"><Link href={`/u/${att.userId}?event=${att.event.slug}`} className="text-[14px] font-medium text-accent hover:underline">View {att.user.name.split(" ")[0]}&apos;s profile</Link></div>
        </div>
      </Shell>
    );
  }
  if (!isOrganizer && !isSelf) {
    return <Shell><div className="mx-auto max-w-md py-20 text-center"><h1 className="text-[24px] font-semibold">Organizers only</h1><p className="mt-2 text-secondary">Join {att.event.title} to connect with {att.user.name.split(" ")[0]}.</p><Button href={`/e/${att.event.slug}`} className="mt-6">Go to event</Button></div></Shell>;
  }
  return (
    <Shell>
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex items-center gap-2 text-[13px] font-medium text-secondary"><ScanLine size={15} /> Check-in · {att.event.title}</div>
        <Card className="p-6 text-center">
          <Avatar name={att.user.name} src={att.user.image} size={96} className="mx-auto" />
          <h1 className="mt-4 font-display text-[30px] font-extrabold tracking-[-0.04em]">{att.user.name}</h1>
          <p className="text-[15px] text-secondary">{att.user.headline || [att.user.title, att.user.company].filter(Boolean).join(" · ")}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5"><StatusBadge status={att.user.status} />{parseList(att.user.roles).slice(0, 3).map((r) => <Badge key={r}>{r}</Badge>)}</div>
          {att.intent && <p className="mt-4 rounded-2xl bg-sunken p-3 text-[14px] text-secondary">&ldquo;{att.intent}&rdquo;</p>}
          <div className="mt-6">
            {att.checkedInAt ? (
              <div className="inline-flex items-center gap-2 rounded-full bg-green-tint px-4 py-2 text-[15px] font-medium text-green"><CheckCircle2 size={18} /> Already checked in · {att.checkedInAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</div>
            ) : (
              <CheckInButton passCode={code} slug={att.event.slug} isSelf={isSelf} />
            )}
          </div>
        </Card>
        <div className="mt-4 text-center">
          <Link href={isOrganizer ? `/dashboard/${att.event.slug}/guests` : `/e/${att.event.slug}`} className="text-[14px] font-medium text-accent hover:underline">{isOrganizer ? "Back to guest list" : "Go to event"}</Link>
        </div>
      </div>
    </Shell>
  );
}
