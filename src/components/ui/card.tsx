import { cn } from "@/lib/utils";

export function Card({ children, className, as: Tag = "div", ...rest }: { children: React.ReactNode; className?: string; as?: "div" | "section" | "article" | "li" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("rounded-3xl bg-elevated shadow-sm border border-separator", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function SectionTitle({ children, action, sub }: { children: React.ReactNode; action?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-[22px] font-semibold tracking-tight">{children}</h2>
        {sub && <p className="mt-0.5 text-[15px] text-secondary">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-separator-strong px-6 py-14 text-center">
      {icon && <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sunken text-secondary">{icon}</div>}
      <h3 className="text-[17px] font-semibold">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-[15px] text-secondary">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
