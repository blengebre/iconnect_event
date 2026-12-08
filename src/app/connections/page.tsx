import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell } from "@/components/nav/shell";
import { EmptyState, SectionTitle } from "@/components/ui/card";
import { PersonCard } from "@/components/person-card";
import { Button } from "@/components/ui/button";
import { Users, StickyNote } from "lucide-react";
import { parseList } from "@/lib/utils";

export const metadata = { title: "People" };

export default async function ConnectionsPage() {
  const user = await requireUser("/connections");
  const [saved, met] = await Promise.all([
    db.connection.findMany({ where: { ownerId: user.id }, include: { target: true, event: { select: { slug: true, title: true } } }, orderBy: { createdAt: "desc" } }),
    db.user.findMany({
      where: { id: { not: user.id }, attendances: { some: { event: { attendances: { some: { userId: user.id } } } } } },
      include: { attendances: { where: { event: { attendances: { some: { userId: user.id } } } }, include: { event: { select: { slug: true, title: true, startsAt: true } } }, orderBy: { event: { startsAt: "desc" } }, take: 1 } },
      orderBy: { name: "asc" },
      take: 200,
    }),
  ]);
  const savedIds = new Set(saved.map((s) => s.targetId));
  const others = met.filter((m) => !savedIds.has(m.id));

  return (
    <Shell>
      <div className="space-y-10">
        <div><h1 className="font-display text-[32px] font-extrabold tracking-[-0.04em] sm:text-[40px]">People</h1><p className="mt-1 text-[15px] text-secondary">Everyone you&apos;ve shared an event with, and the ones you saved.</p></div>
        <section>
          <SectionTitle sub="With your private notes">Saved</SectionTitle>
          {saved.length === 0 ? (
            <EmptyState icon={<StickyNote size={22} />} title="Nobody saved yet" body="Tap “Save” on a profile to keep them here." />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {saved.map((s) => (
                <PersonCard key={s.id} person={s.target} href={`/u/${s.targetId}${s.event ? `?event=${s.event.slug}` : ""}`} highlightInterests={parseList(user.interests)}
                  footer={<div className="space-y-1">{s.note && <p className="rounded-xl bg-yellow-tint px-3 py-2 text-[13px] text-yellow">{s.note}</p>}{s.event && <p className="text-[12px] text-tertiary">Met at {s.event.title}</p>}</div>} />
              ))}
            </div>
          )}
        </section>
        <section>
          <SectionTitle sub={`${others.length} people from your events`}>People you&apos;ve met</SectionTitle>
          {others.length === 0 ? (
            <EmptyState icon={<Users size={22} />} title="No shared events yet" body="Join an event to see who else is there." action={<Button href="/explore">Explore events</Button>} />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {others.map((p) => {
                const ev = p.attendances[0]?.event;
                return <PersonCard key={p.id} person={p} href={`/u/${p.id}${ev ? `?event=${ev.slug}` : ""}`} highlightInterests={parseList(user.interests)} footer={ev ? <p className="text-[12px] text-tertiary">From {ev.title}</p> : null} />;
              })}
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}
