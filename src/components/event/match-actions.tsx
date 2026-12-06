"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { MessageCircle, Send, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendMessage } from "@/actions/social";
import { firstName } from "@/lib/utils";

export function MatchActions({ userId, slug, icebreaker, name, met }: { userId: string; slug: string; icebreaker: string; name: string; met?: React.ReactNode }) {
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="border-t border-separator pt-3">
      <div className="rounded-2xl bg-sunken p-3">
        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-tertiary">Suggested opener</div>
        <p className="text-[14px] leading-snug">{icebreaker}</p>
      </div>
      <div className="mt-3 flex gap-2">
        <Button size="sm" disabled={sent} loading={pending} onClick={() => start(async () => {
          const r = await sendMessage(userId, icebreaker);
          if (r?.error) toast.error(r.error); else { setSent(true); toast.success(`Sent to ${firstName(name)}`); router.push(`/messages/${userId}?event=${slug}`); }
        })}><Send size={14} /> {sent ? "Sent" : "Send it"}</Button>
        <Button size="sm" variant="secondary" href={`/messages/${userId}?event=${slug}`}><MessageCircle size={14} /> Write my own</Button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {met}
        <Link href={`/u/${userId}?event=${slug}`} className="ml-auto inline-flex items-center gap-1 text-[13px] font-medium text-secondary hover:text-fg"><UserRound size={14} /> Profile</Link>
      </div>
    </div>
  );
}
