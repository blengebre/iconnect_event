"use client";
import Link from "next/link";
import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline" | "white" | "ink";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-hover shadow-[0_8px_20px_-6px_color-mix(in_srgb,var(--accent)_55%,transparent)]",
  secondary: "bg-accent-tint text-accent-fg hover:bg-[color-mix(in_srgb,var(--accent)_18%,var(--bg-elevated))]",
  ghost: "bg-transparent text-fg hover:bg-sunken",
  outline: "bg-elevated border-[1.5px] border-separator-strong text-fg hover:border-fg",
  danger: "bg-red text-white hover:opacity-90",
  white: "bg-white text-[#121110] hover:bg-white/90 shadow-[0_10px_24px_-8px_rgba(0,0,0,0.35)]",
  ink: "bg-fg text-bg hover:opacity-90",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[13px] gap-1.5",
  md: "h-11 px-5 text-[15px] gap-2",
  lg: "h-12 px-6 text-[16px] gap-2",
  icon: "h-10 w-10 p-0",
};

type BaseProps = { variant?: Variant; size?: Size; loading?: boolean; className?: string; children?: React.ReactNode };
type ButtonProps = BaseProps & React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type LinkProps = BaseProps & React.ComponentProps<typeof Link> & { href: string };

export const Button = forwardRef<HTMLButtonElement, ButtonProps | LinkProps>(function Button(props, ref) {
  const { variant = "primary", size = "md", loading, className, children, ...rest } = props;
  const cls = cn(
    "focus-ring inline-flex items-center justify-center rounded-full font-semibold leading-none whitespace-nowrap select-none",
    "transition-all duration-150 ease-out active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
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
