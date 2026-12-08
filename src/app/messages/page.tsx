import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Shell } from "@/components/nav/shell";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { relativeTime, truncate, cn } from "@/lib/utils";
import { MessageCircle } from "lucide-react";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  const user = await requireUser("/messages");
  const msgs = await db.message.findMany({
    where: { OR: [{ senderId: user.id }, { recipientId: user.id }] },
    orderBy: { createdAt: "desc" },
    include: { sender: { select: { id: true, name: true, image: true, headline: true } }, recipient: { select: { id: true, name: true, image: true, headline: true } } },
    take: 500,
  });
  const threads = new Map<string, { other: { id: string; name: string; image: string | null; headline: string | null }; last: typeof msgs[number]; unread: number }>();
  for (const m of msgs) {
    const other = m.senderId === user.id ? m.recipient : m.sender;
    const t = threads.get(other.id);
    const unread = m.recipientId === user.id && !m.readAt ? 1 : 0;
    if (!t) threads.set(other.id, { other, last: m, unread });
    else t.unread += unread;
  }
  const list = [...threads.values()];

  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 font-display text-[32px] font-extrabold tracking-[-0.04em] sm:text-[40px]">Messages</h1>
        {list.length === 0 ? (
          <EmptyState icon={<MessageCircle size={22} />} title="No conversations yet" body="Join an event and say hello to someone from the guest list." action={<Button href="/explore">Explore events</Button>} />
        ) : (
          <ul className="divide-y divide-separator overflow-hidden rounded-3xl border border-separator bg-elevated">
            {list.map(({ other, last, unread }) => (
              <li key={other.id}>
                <Link href={`/messages/${other.id}`} className="flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-sunken active:bg-sunken">
                  <Avatar name={other.name} src={other.image} size={48} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3"><span className={cn("truncate text-[15px]", unread ? "font-semibold" : "font-medium")}>{other.name}</span><span className="shrink-0 text-[12px] text-tertiary">{relativeTime(last.createdAt)}</span></div>
                    <div className={cn("truncate text-[14px]", unread ? "text-fg" : "text-secondary")}>{last.senderId === user.id ? "You: " : ""}{truncate(last.body, 80)}</div>
                  </div>
                  {unread > 0 && <span className="min-w-[20px] rounded-full bg-accent px-1.5 text-center text-[11px] font-semibold leading-5 text-accent-fg">{unread}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Shell>
  );
}
