"use client";
import Link from "next/link";
import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "outline" | "white";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-accent-fg hover:bg-accent-hover shadow-sm",
  secondary: "bg-sunken text-fg hover:bg-separator-strong/60",
  ghost: "bg-transparent text-fg hover:bg-sunken",
  outline: "bg-transparent border border-separator-strong text-fg hover:bg-sunken",
  danger: "bg-red text-white hover:opacity-90",
  white: "bg-white text-black hover:bg-white/90 shadow-md",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[13px] gap-1.5",
  md: "h-11 px-5 text-[15px] gap-2",
  lg: "h-13 px-6 text-base gap-2",
  icon: "h-10 w-10 p-0",
};

type BaseProps = { variant?: Variant; size?: Size; loading?: boolean; className?: string; children?: React.ReactNode };
type ButtonProps = BaseProps & React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };
type LinkProps = BaseProps & React.ComponentProps<typeof Link> & { href: string };

export const Button = forwardRef<HTMLButtonElement, ButtonProps | LinkProps>(function Button(props, ref) {
  const { variant = "primary", size = "md", loading, className, children, ...rest } = props;
  const cls = cn(
    "focus-ring inline-flex items-center justify-center rounded-xl font-medium leading-none whitespace-nowrap select-none",
    "transition-[background-color,transform,opacity,box-shadow] duration-150 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none",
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
