import { requireOrganizer } from "@/lib/dashboard";
import { db } from "@/lib/db";
import { AnnouncementForm, DeleteAnnouncement } from "@/components/dashboard/forms";
import { Card } from "@/components/ui/card";
import { relativeTime } from "@/lib/utils";
import { Pin } from "lucide-react";

export default async function DashboardAnnouncements({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, attendees } = await requireOrganizer(slug);
  const list = await db.announcement.findMany({ where: { eventId: event.id }, orderBy: [{ pinned: "desc" }, { createdAt: "desc" }] });
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div>
        <h2 className="font-display text-[26px] font-extrabold tracking-[-0.04em]">Announcements</h2>
        <p className="mb-4 text-[14px] text-secondary">Shown at the top of the event page for all {attendees.length} guests. Pinned ones stay first.</p>
        {list.length === 0 ? <p className="rounded-3xl border border-dashed border-separator-strong p-8 text-center text-[14px] text-secondary">Nothing posted yet.</p> : (
          <div className="space-y-2">{list.map((a) => <Card key={a.id} className="flex items-start gap-3 p-4"><div className="min-w-0 flex-1"><p className="whitespace-pre-wrap text-[15px]">{a.body}</p><div className="mt-1 flex items-center gap-2 text-[12px] text-tertiary">{a.pinned && <span className="inline-flex items-center gap-1 text-accent"><Pin size={11} /> Pinned</span>}{relativeTime(a.createdAt)}</div></div><DeleteAnnouncement id={a.id} /></Card>)}</div>
        )}
      </div>
      <Card className="h-fit p-5"><h3 className="mb-3 text-[15px] font-semibold">Post an update</h3><AnnouncementForm eventId={event.id} /></Card>
    </div>
  );
}
