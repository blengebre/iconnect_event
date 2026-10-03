import { cn } from "@/lib/utils";

export function Card({ children, className, as: Tag = "div", ...rest }: { children: React.ReactNode; className?: string; as?: "div" | "section" | "article" | "li" } & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={cn("rounded-[18px] border border-[#d9cdb9] bg-[#f8f4ef] shadow-[0_1px_0_rgba(23,18,15,0.02)]", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function SectionTitle({ children, action, sub }: { children: React.ReactNode; action?: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-[28px] font-semibold tracking-[-0.03em] text-[#1d1714]">{children}</h2>
        {sub && <p className="mt-1 text-[15px] text-[#5d544d]">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon?: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[22px] border border-dashed border-[#d9cdb9] bg-[#f6f1ea] px-6 py-16 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
      {icon && <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d9cdb9] bg-[#f0e8df] text-[#5d544d]">{icon}</div>}
      <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-[#1d1714]">{title}</h3>
      {body && <p className="mt-2 max-w-md text-[15px] leading-6 text-[#5d544d]">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
