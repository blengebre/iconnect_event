"use client";
import Link from "next/link";
import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline" | "white";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-[#677d62] text-white hover:bg-[#536b50] shadow-[0_10px_18px_rgba(103,125,98,0.18)]",
  secondary: "bg-[#edf2e9] text-[#1d1714] border border-[#d4dbc9] hover:bg-[#e2eadf]",
  ghost: "bg-transparent text-[#1d1714] hover:bg-[#efe8df]",
  outline: "bg-transparent border border-[#d9cdb9] text-[#1d1714] hover:bg-[#f3eee7]",
  danger: "bg-red text-white hover:opacity-90",
  white: "bg-white text-[#1d1714] hover:bg-white/90 shadow-[0_10px_18px_rgba(18,14,10,0.08)]",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px] gap-1.5",
  md: "h-11 px-5 text-[15px] gap-2",
  lg: "h-[46px] px-5 text-[15px] gap-2",
  icon: "h-10 w-10 p-0",
};

type BaseProps = { variant?: Variant; size?: Size; loading?: boolean; className?: string; children?: React.ReactNode };
type ButtonProps = BaseProps & React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type LinkProps = BaseProps & React.ComponentProps<typeof Link> & { href: string };

export const Button = forwardRef<HTMLButtonElement, ButtonProps | LinkProps>(function Button(props, ref) {
  const { variant = "primary", size = "md", loading, className, children, ...rest } = props;
  const cls = cn(
    "focus-ring inline-flex items-center justify-center rounded-xl font-medium leading-none whitespace-nowrap select-none",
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
