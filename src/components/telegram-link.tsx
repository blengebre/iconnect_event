"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Bell, BellOff, ExternalLink, Link2, Unlink } from "lucide-react";
import { createTelegramLink, setTelegramNotifications, unlinkTelegram } from "@/actions/telegram";
import { Button } from "@/components/ui/button";

type Account = { username: string | null; notificationsEnabled: boolean } | null;

export function TelegramLinkPanel({ account, configured }: { account: Account; configured: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div>
      <div className="flex items-center gap-2">
        <Link2 size={17} className="text-accent" />
        <h2 className="text-[17px] font-semibold">Telegram</h2>
      </div>
      <p className="mt-1 text-[14px] text-secondary">Get a pre-event match reminder and one post-event follow-up. Your Telegram account is private to you.</p>
      {!account ? (
        <div className="mt-4">
          {url ? (
            <Button href={url} target="_blank" rel="noreferrer" size="sm"><ExternalLink size={14} /> Open Telegram to connect</Button>
          ) : (
            <Button size="sm" disabled={!configured} loading={pending} onClick={() => start(async () => {
              const result = await createTelegramLink();
              if (result.error) toast.error(result.error);
              else if (result.url) setUrl(result.url);
            })}><Link2 size={14} /> Connect Telegram</Button>
          )}
          {!configured && <p className="mt-2 text-[12px] text-tertiary">The event bot will be available once its Telegram account is configured.</p>}
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-auto text-[13px] font-medium">Connected{account.username ? ` as @${account.username}` : ""}</span>
          <Button size="sm" variant="outline" loading={pending} onClick={() => start(async () => {
            await setTelegramNotifications(!account.notificationsEnabled);
            toast.success(account.notificationsEnabled ? "Telegram reminders paused." : "Telegram reminders resumed.");
          })}>{account.notificationsEnabled ? <><BellOff size={14} /> Pause reminders</> : <><Bell size={14} /> Resume reminders</>}</Button>
          <Button size="sm" variant="ghost" loading={pending} onClick={() => start(async () => {
            await unlinkTelegram();
            setUrl(null);
            toast.success("Telegram disconnected.");
          })}><Unlink size={14} /> Disconnect</Button>
        </div>
      )}
    </div>
  );
}
