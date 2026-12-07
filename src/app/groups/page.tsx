import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleDashed } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getGroups, type GroupSummary } from "@/lib/groups";
import { formatShortDate, relativeTime, truncate, firstName, cn } from "@/lib/utils";
import { Shell } from "@/components/nav/shell";
import { Avatar } from "@/components/ui/avatar";
import { Card, EmptyState } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HideGroupButton } from "@/components/groups/hide-button";

export const metadata = { title: "Groups" };

export default async function GroupsPage() {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent("/groups")}`);
  const groups = await getGroups(user.id);
  const shown = groups.filter((g) => !g.hidden);
  const hidden = groups.filter((g) => g.hidden);

  return (
    <Shell>
      <div className="mx-auto max-w-3xl">
        <h1 className="flex items-center gap-2 font-display text-[34px] font-extrabold tracking-[-0.04em]"><CircleDashed size={24} className="text-accent" /> Groups</h1>
        <p className="mt-1 text-[15px] text-secondary">Your circles from every event. They keep going after the event ends: share the deck, plan the next coffee, keep helping each other.</p>

        {groups.length === 0 ? (
          <div className="mt-8"><EmptyState icon={<CircleDashed size={22} />} title="No groups yet" body="When an event has circles, you're put in a small group of people who can help each other. It shows up here and keeps going after the event." action={<Button href="/explore">Find an event</Button>} /></div>
        ) : (
          <>
            <ul className="mt-6 space-y-3">
              {shown.map((g) => <GroupRow key={g.id} g={g} meId={user.id} />)}
              {shown.length === 0 && <li className="text-[14px] text-secondary">All your groups are hidden.</li>}
            </ul>
            {hidden.length > 0 && (
              <details className="mt-8">
                <summary className="cursor-pointer text-[14px] font-semibold text-secondary">Hidden groups ({hidden.length})</summary>
                <ul className="mt-3 space-y-2">
                  {hidden.map((g) => (
                    <li key={g.id}><Card className="flex items-center gap-3 p-3">
                      <Link href={`/groups/${g.id}`} className="min-w-0 flex-1"><div className="truncate text-[14px] font-semibold">{g.name}</div><div className="truncate text-[12px] text-secondary">{g.event.title}</div></Link>
                      <HideGroupButton circleId={g.id} hidden />
                    </Card></li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}

function GroupRow({ g, meId }: { g: GroupSummary; meId: string }) {
  const others = g.people.filter((p) => p.id !== meId);
  return (
    <li data-group={g.name}>
      <Link href={`/groups/${g.id}`} className="block">
        <Card className="flex items-center gap-4 p-4 transition hover:border-separator-strong hover:shadow-md">
          <div className="flex shrink-0 -space-x-3">
            {others.slice(0, 3).map((p) => <Avatar key={p.id} name={p.name} src={p.image} size={40} className="ring-2 ring-elevated" />)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-[16px] font-bold">{g.name}</span>
              {g.current && <span className="rounded-full bg-accent-tint px-2 py-0.5 text-[11px] font-bold text-accent">Your circle now</span>}
            </div>
            <div className="truncate text-[13px] text-secondary">{g.event.title}{g.round > 1 ? ` · round ${g.round}` : ""} · {formatShortDate(g.event.startsAt)} · {g.people.length} people</div>
            <div className={cn("mt-1 truncate text-[14px]", g.unread ? "font-semibold text-fg" : "text-secondary")}>
              {g.last ? <>{g.last.mine ? "You" : firstName(g.last.sender)}: {truncate(g.last.body, 90)}</> : <span className="text-tertiary">No messages yet. Say hello.</span>}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            {g.last && <span className="text-[12px] text-tertiary">{relativeTime(g.last.at)}</span>}
            {g.unread > 0 && <span data-unread={g.unread} className="min-w-[22px] rounded-full bg-accent px-1.5 py-0.5 text-center text-[12px] font-bold text-white">{g.unread > 99 ? "99+" : g.unread}</span>}
          </div>
        </Card>
      </Link>
    </li>
  );
}
