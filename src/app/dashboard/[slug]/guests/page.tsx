import { requireOrganizer } from "@/lib/dashboard";
import { GuestTable } from "@/components/dashboard/guest-table";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { parseList } from "@/lib/utils";

export default async function DashboardGuests({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, attendees } = await requireOrganizer(slug);
  const rows = attendees.map((a) => ({
    id: a.id, userId: a.userId, name: a.user.name, image: a.user.image, headline: a.user.headline, title: a.user.title, company: a.user.company,
    status: a.user.status, roles: parseList(a.user.roles), intent: a.intent, joinedAt: a.joinedAt.toISOString(), checkedInAt: a.checkedInAt?.toISOString() ?? null,
    passCode: a.passCode, isOrganizer: a.userId === event.organizerId,
  }));
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-display text-[26px] font-extrabold tracking-[-0.04em]">Guests</h2><p className="text-[14px] text-secondary">{rows.length} going · {rows.filter((r) => r.checkedInAt).length} checked in</p></div>
        <a href={`/dashboard/${slug}/guests.csv`} download><Button variant="secondary" size="sm"><Download size={14} /> Export CSV</Button></a>
      </div>
      <GuestTable rows={rows} slug={slug} />
    </div>
  );
}
