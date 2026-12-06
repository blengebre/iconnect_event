import Link from "next/link";
import { cn } from "@/lib/utils";

type Tone = "default" | "light" | "ink";

/**
 * iConnect Events wordmark: a heavy grotesque "iConnect" whose "i" sits on a
 * berbere-red dot, and a tracked-out "EVENTS" beside it.
 */
export function Wordmark({ tone = "default", size = "md", className, stacked }: { tone?: Tone; size?: "sm" | "md" | "lg" | "xl"; className?: string; stacked?: boolean }) {
  const color = tone === "light" ? "text-white" : tone === "ink" ? "text-black" : "text-fg";
  const sub = tone === "light" ? "text-white/70" : tone === "ink" ? "text-black/60" : "text-secondary";
  const dot = tone === "ink" ? "bg-[#d93a24]" : tone === "light" ? "bg-[#ff5a3d]" : "bg-accent";
  const main = { sm: "text-[18px]", md: "text-[22px]", lg: "text-[34px]", xl: "text-[56px]" }[size];
  const small = { sm: "text-[8px] tracking-[0.3em]", md: "text-[9px] tracking-[0.32em]", lg: "text-[11px] tracking-[0.36em]", xl: "text-[14px] tracking-[0.4em]" }[size];
  return (
    <span className={cn("inline-flex leading-none", stacked ? "flex-col items-start gap-1.5" : "items-baseline gap-2", color, className)}>
      <span className={cn("font-display font-extrabold tracking-[-0.05em]", main)}>
        <span className="relative">ı<span className={cn("absolute left-1/2 top-[0.06em] h-[0.2em] w-[0.2em] -translate-x-1/2 rounded-full", dot)} /></span>Connect
      </span>
      <span className={cn("font-sans font-semibold uppercase", small, sub)}>Events</span>
    </span>
  );
}

export function Logo({ className, href = "/", light, ink }: { className?: string; href?: string; light?: boolean; ink?: boolean }) {
  return (
    <Link href={href} className={cn("inline-flex items-center", className)} aria-label="iConnect Events home">
      <Wordmark tone={light ? "light" : ink ? "ink" : "default"} />
    </Link>
  );
}

/** Square monogram for badges, passes and favicons. */
export function Monogram({ size = 28, tone = "default", className }: { size?: number; tone?: Tone; className?: string }) {
  const bg = tone === "light" ? "bg-white text-black" : tone === "ink" ? "bg-black text-white" : "bg-accent text-white";
  return (
    <span className={cn("inline-flex items-center justify-center rounded-[28%] font-display font-extrabold tracking-[-0.06em]", bg, className)} style={{ width: size, height: size, fontSize: size * 0.5 }} aria-hidden>
      iC
    </span>
  );
}
