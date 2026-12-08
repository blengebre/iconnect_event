import { cn } from "@/lib/utils";

export function Card({ children, className, as: Tag = "div", ...rest }: { children: React.ReactNode; className?: string; as?: "div" | "section" | "article" | "li" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("rounded-[22px] border border-separator bg-elevated shadow-sm transition-shadow duration-200 hover:shadow-glow", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function SectionTitle({ children, action, sub }: { children: React.ReactNode; action?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-[26px] font-bold tracking-[-0.035em] text-fg">{children}</h2>
        {sub && <p className="mt-1.5 text-[15px] leading-relaxed text-secondary">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-separator-strong bg-elevated px-6 py-16 text-center">
      {icon && <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-tint text-accent">{icon}</div>}
      <h3 className="font-display text-[20px] font-bold tracking-[-0.03em] text-fg">{title}</h3>
      {body && <p className="mt-2 max-w-md text-[15px] leading-6 text-secondary">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
