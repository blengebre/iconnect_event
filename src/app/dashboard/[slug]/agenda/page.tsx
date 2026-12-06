import { requireOrganizer } from "@/lib/dashboard";
import { db } from "@/lib/db";
import { AgendaForm, DeleteAgenda } from "@/components/dashboard/forms";
import { Card } from "@/components/ui/card";
import { formatTime } from "@/lib/utils";

export default async function DashboardAgenda({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event } = await requireOrganizer(slug);
  const items = await db.agendaItem.findMany({ where: { eventId: event.id }, orderBy: { startsAt: "asc" } });
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div>
        <h2 className="font-display text-[26px] font-extrabold tracking-[-0.04em]">Agenda</h2>
        <p className="mb-4 text-[14px] text-secondary">Shown on the invite page, live during the event.</p>
        {items.length === 0 ? <p className="rounded-3xl border border-dashed border-separator-strong p-8 text-center text-[14px] text-secondary">No sessions yet.</p> : (
          <Card className="divide-y divide-separator">{items.map((i) => <div key={i.id} className="flex items-center gap-4 p-4"><div className="w-28 shrink-0 text-[13px] font-medium tabular-nums text-secondary">{formatTime(i.startsAt)} – {formatTime(i.endsAt)}</div><div className="min-w-0 flex-1"><div className="text-[15px] font-medium">{i.title}</div><div className="text-[13px] text-secondary">{[i.speaker, i.location].filter(Boolean).join(" · ")}</div></div><DeleteAgenda id={i.id} /></div>)}</Card>
        )}
      </div>
      <Card className="h-fit p-5"><h3 className="mb-3 text-[15px] font-semibold">Add a session</h3><AgendaForm eventId={event.id} start={event.startsAt.toISOString()} /></Card>
    </div>
  );
}
