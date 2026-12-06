"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function left(endsAt: string) {
  return Math.max(0, Math.round((new Date(endsAt).getTime() - Date.now()) / 1000));
}

export function formatLeft(s: number) {
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

/** Counts down to the end of the round. Renders nothing without a timer. */
export function RoundClock({ endsAt, className, suffix = " left", done = "Time's up" }: { endsAt: string | null; className?: string; suffix?: string; done?: string }) {
  const [secs, setSecs] = useState<number | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    const tick = () => setSecs(left(endsAt));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [endsAt]);
  if (!endsAt || secs === null) return null;
  return (
    <span className={cn("tabular-nums", className)} role="timer" aria-live="off">
      {secs > 0 ? `${formatLeft(secs)}${suffix}` : done}
    </span>
  );
}

/**
 * Keeps an open page in step with the host: when a new round starts (or the timer changes)
 * it refreshes the page, so guests see their new circle without reloading.
 */
export function RoundWatcher({ slug, round, endsAt, every = 15000 }: { slug: string; round: number; endsAt: string | null; every?: number }) {
  const router = useRouter();
  const seen = useRef({ round, endsAt });
  useEffect(() => { seen.current = { round, endsAt }; }, [round, endsAt]);
  useEffect(() => {
    const id = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/events/${slug}/round`, { cache: "no-store" });
        if (!res.ok) return;
        const now = (await res.json()) as { round: number; endsAt: string | null };
        if (now.round !== seen.current.round) {
          toast(`Round ${now.round} has started`, { description: "You have a new circle. Go and find them!" });
          router.refresh();
        } else if (now.endsAt !== seen.current.endsAt) {
          router.refresh();
        }
        seen.current = { round: now.round, endsAt: now.endsAt };
      } catch { /* offline: try again next time */ }
    }, every);
    return () => clearInterval(id);
  }, [slug, every, router]);
  return null;
}
