"use client";

import Link from "next/link";
import { useEffect, useTransition } from "react";
import { markNotificationsRead, markAllNotificationsRead } from "@/actions/notifications";
import { relativeTime, cn } from "@/lib/utils";
import {
  Handshake, Heart, CircleDashed, MessageCircle, CalendarDays,
  Trophy, Bell, ArrowBigUp, UserPlus, Star, Sparkles,
} from "lucide-react";

type Notif = { id: string; kind: string; title: string; body: string; href: string | null; imageUrl: string | null; readAt: Date | null; createdAt: Date };

const icons: Record<string, React.ElementType> = {
  meeting_request: Handshake,
  meeting_confirmed: Handshake,
  kudos: Heart,
  circle_match: CircleDashed,
  circle_message: MessageCircle,
  event_reminder: CalendarDays,
  event_joined: UserPlus,
  badge_earned: Trophy,
  new_message: MessageCircle,
  question_upvote: ArrowBigUp,
  meetup_accepted: Star,
  level_up: Sparkles,
};

const tones: Record<string, string> = {
  meeting_request: "bg-gold/15 text-gold",
  meeting_confirmed: "bg-emerald/15 text-emerald",
  kudos: "bg-accent/15 text-accent",
  circle_match: "bg-purple/15 text-purple",
  circle_message: "bg-blue/15 text-blue",
  event_reminder: "bg-accent/15 text-accent",
  event_joined: "bg-emerald/15 text-emerald",
  badge_earned: "bg-gold/15 text-gold",
  new_message: "bg-blue/15 text-blue",
  question_upvote: "bg-accent/15 text-accent",
  meetup_accepted: "bg-emerald/15 text-emerald",
  level_up: "bg-gold/15 text-gold",
};

export function NotificationList({ initial }: { initial: Notif[] }) {
  const [, startTransition] = useTransition();
  const unreadIds = initial.filter((n) => !n.readAt).map((n) => n.id);

  useEffect(() => {
    if (unreadIds.length > 0) {
      startTransition(() => { markNotificationsRead(unreadIds); });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const hasUnread = unreadIds.length > 0;

  return (
    <>
      {hasUnread && (
        <div className="flex items-center justify-between bg-sunken px-4 py-2.5">
          <span className="text-[13px] font-semibold text-secondary">{unreadIds.length} new</span>
          <button
            onClick={() => startTransition(() => { markAllNotificationsRead(); })}
            className="text-[13px] font-medium text-accent hover:underline"
          >
            Mark all read
          </button>
        </div>
      )}
      {initial.map((n) => {
        const Icon = icons[n.kind] ?? Bell;
        const tone = tones[n.kind] ?? "bg-sunken text-secondary";
        const inner = (
          <div className={cn("flex gap-3 px-4 py-3.5 transition", !n.readAt && "bg-accent/[0.03]", n.href && "hover:bg-sunken")}>
            <span className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full", tone)}>
              <Icon size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className={cn("text-[14px] leading-snug", !n.readAt ? "font-semibold text-fg" : "font-medium text-fg")}>{n.title}</p>
                {!n.readAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent" />}
              </div>
              <p className="mt-0.5 text-[13px] leading-snug text-secondary">{n.body}</p>
              <p className="mt-1 text-[11px] text-tertiary">{relativeTime(n.createdAt)}</p>
            </div>
          </div>
        );
        return n.href ? (
          <Link key={n.id} href={n.href} className="block">
            {inner}
          </Link>
        ) : (
          <div key={n.id}>{inner}</div>
        );
      })}
    </>
  );
}
