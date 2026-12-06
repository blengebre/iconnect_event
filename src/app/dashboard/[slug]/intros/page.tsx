import Link from "next/link";
import { requireOrganizer } from "@/lib/dashboard";
import { bestIntroductions, toMatchProfile } from "@/lib/matching";
import { Avatar } from "@/components/ui/avatar";
import { StatusBadge } from "@/components/ui/badge";
import { Card, EmptyState } from "@/components/ui/card";
import { IntroButton } from "@/components/dashboard/intro-button";
import { Sparkles, ArrowLeftRight } from "lucide-react";

export default async function DashboardIntros({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { event, attendees, user } = await requireOrganizer(slug);
  const profiles = attendees.filter((a) => a.userId !== user.id).map((a) => toMatchProfile(a.user, a));
  const pairs = bestIntroductions(profiles, 15);
  const byId = new Map(attendees.map((a) => [a.userId, a]));
  return (
    <div>
      <h2 className="flex items-center gap-2 font-display text-[26px] font-extrabold tracking-[-0.04em]"><Sparkles size={20} className="text-accent" /> Best introductions</h2>
      <p className="mb-5 text-[14px] text-secondary">The strongest pairs in the room. One tap sends both a note.</p>
      {pairs.length === 0 ? <EmptyState icon={<ArrowLeftRight size={22} />} title="Not enough guests yet" body="Appears once a few guests have joined." /> : (
        <div className="grid gap-3 md:grid-cols-2">
          {pairs.map((p) => { const a = byId.get(p.a.id)!, b = byId.get(p.b.id)!; return (
            <Card key={p.a.id + p.b.id} className="p-4">
              <div className="flex items-center gap-3">
                <Person user={a.user} slug={slug} />
                <div className="flex flex-col items-center text-accent"><ArrowLeftRight size={18} /><span className="text-[13px] font-semibold">{p.score}%</span></div>
                <Person user={b.user} slug={slug} right />
              </div>
              <ul className="mt-3 space-y-1 border-t border-separator pt-3 text-[13px] text-secondary">{p.reasons.map((r) => <li key={r}>· {r}</li>)}</ul>
              <div className="mt-3"><IntroButton aId={a.userId} aName={a.user.name} bId={b.userId} bName={b.user.name} eventId={event.id} eventTitle={event.title} reason={p.reasons[0] ?? ""} /></div>
            </Card>
          ); })}
        </div>
      )}
    </div>
  );
}

function Person({ user, slug, right }: { user: { id: string; name: string; image?: string | null; headline?: string | null; title?: string | null; status: string }; slug: string; right?: boolean }) {
  return (
    <Link href={`/u/${user.id}?event=${slug}`} className={`flex min-w-0 flex-1 items-center gap-2.5 ${right ? "flex-row-reverse text-right" : ""}`}>
      <Avatar name={user.name} src={user.image} size={44} />
      <div className="min-w-0"><div className="truncate text-[14px] font-semibold">{user.name}</div><div className="truncate text-[12px] text-secondary">{user.headline || user.title}</div><StatusBadge status={user.status} size="xs" /></div>
    </Link>
  );
}
