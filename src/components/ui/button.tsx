"use client";
import Link from "next/link";
import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline" | "white" | "ink";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-hover shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_1px_3px_rgba(0,0,0,0.08),0_6px_16px_-4px_color-mix(in_srgb,var(--accent)_45%,transparent)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_1px_3px_rgba(0,0,0,0.1),0_10px_24px_-4px_color-mix(in_srgb,var(--accent)_50%,transparent)]",
  secondary: "bg-accent-tint text-accent-fg hover:bg-[color-mix(in_srgb,var(--accent)_18%,var(--bg-elevated))]",
  ghost: "bg-transparent text-fg hover:bg-sunken",
  outline: "bg-elevated border-[1.5px] border-separator-strong text-fg hover:border-fg/30 hover:shadow-sm",
  danger: "bg-red text-white hover:opacity-90 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_3px_rgba(0,0,0,0.08)]",
  white: "bg-white text-[#0f0e0d] hover:bg-white/95 shadow-[0_1px_3px_rgba(0,0,0,0.06),0_8px_24px_-4px_rgba(0,0,0,0.12)]",
  ink: "bg-fg text-bg hover:opacity-90",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[13px] gap-1.5",
  md: "h-11 px-5 text-[15px] gap-2",
  lg: "h-[52px] px-7 text-[16px] gap-2.5",
  icon: "h-10 w-10 p-0",
};

type BaseProps = { variant?: Variant; size?: Size; loading?: boolean; className?: string; children?: React.ReactNode };
type ButtonProps = BaseProps & React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type LinkProps = BaseProps & React.ComponentProps<typeof Link> & { href: string };

export const Button = forwardRef<HTMLButtonElement, ButtonProps | LinkProps>(function Button(props, ref) {
  const { variant = "primary", size = "md", loading, className, children, ...rest } = props;
  const cls = cn(
    "focus-ring inline-flex items-center justify-center rounded-full font-semibold leading-none whitespace-nowrap select-none",
    "transition-all duration-200 ease-out active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none",
    variants[variant], sizes[size], className,
  );
  if ("href" in rest && rest.href) {
    const { href, ...linkRest } = rest as LinkProps;
    return <Link href={href} className={cls} {...(linkRest as object)}>{children}</Link>;
  }
  const { disabled, ...btnRest } = rest as ButtonProps;
  return (
    <button ref={ref} className={cls} disabled={disabled || loading} {...btnRest}>
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
});
