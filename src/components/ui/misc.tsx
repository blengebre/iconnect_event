import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-sunken", className)} />;
}

export function Divider({ className, label }: { className?: string; label?: string }) {
  if (label) {
    return (
      <div className={cn("flex items-center gap-3 text-[13px] text-tertiary", className)}>
        <span className="h-px flex-1 bg-separator" />{label}<span className="h-px flex-1 bg-separator" />
      </div>
    );
  }
  return <hr className={cn("border-separator", className)} />;
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded-md border border-separator-strong bg-sunken px-1.5 py-0.5 font-mono text-[11px] text-secondary">{children}</kbd>;
}

const fills = {
  ink: "bg-fg text-bg",
  accent: "bg-accent text-white",
  gold: "bg-gold text-[#121110]",
  emerald: "bg-emerald text-white",
} as const;

export function Stat({ label, value, hint, tone, fill }: { label: string; value: React.ReactNode; hint?: string; tone?: "accent" | "blue" | "green" | "orange" | "purple"; fill?: keyof typeof fills }) {
  if (fill) {
    return (
      <div className={cn("rounded-[22px] p-5", fills[fill])}>
        <div className="text-[13px] font-semibold opacity-80">{label}</div>
        <div className="numeral mt-3 text-[48px] tabular-nums">{value}</div>
        {hint && <div className="mt-1 text-[12px] font-medium opacity-70">{hint}</div>}
      </div>
    );
  }
  return (
    <div className="rounded-[22px] border border-separator bg-elevated p-5">
      <div className="text-[13px] font-semibold text-secondary">{label}</div>
      <div className={cn("numeral mt-3 text-[48px] tabular-nums", tone && `text-${tone}`)}>{value}</div>
      {hint && <div className="mt-1 text-[12px] text-tertiary">{hint}</div>}
    </div>
  );
}
