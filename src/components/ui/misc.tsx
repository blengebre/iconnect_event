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

export function Stat({ label, value, hint, tone }: { label: string; value: React.ReactNode; hint?: string; tone?: "accent" | "blue" | "green" | "orange" | "purple" }) {
  return (
    <div className="rounded-2xl bg-elevated border border-separator p-4">
      <div className="text-[13px] font-medium text-secondary">{label}</div>
      <div className={cn("mt-1 text-[28px] font-semibold tracking-tight tabular-nums", tone && `text-${tone}`)}>{value}</div>
      {hint && <div className="mt-0.5 text-[12px] text-tertiary">{hint}</div>}
    </div>
  );
}
