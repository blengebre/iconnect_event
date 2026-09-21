import { cn } from "@/lib/utils";

export function Field({ label, hint, error, children, className, optional }: { label?: string; hint?: string; error?: string; children: React.ReactNode; className?: string; optional?: boolean }) {
  return (
    <label className={cn("block", className)}>
      {label && (
        <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-medium text-secondary">
          <span>{label}</span>
          {optional && <span className="text-tertiary font-normal">Optional</span>}
        </span>
      )}
      {children}
      {error ? <span className="mt-1.5 block text-[13px] text-red">{error}</span> : hint ? <span className="mt-1.5 block text-[13px] text-tertiary">{hint}</span> : null}
    </label>
  );
}
