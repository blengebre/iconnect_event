import { cn } from "@/lib/utils";
import { Briefcase, Sparkles, TrendingUp, Wallet, Handshake } from "lucide-react";

type Tone = "neutral" | "blue" | "green" | "orange" | "purple" | "red" | "accent" | "yellow";
const tones: Record<Tone, string> = {
  neutral: "bg-sunken text-secondary",
  blue: "bg-blue-tint text-blue",
  green: "bg-green-tint text-green",
  orange: "bg-orange-tint text-orange",
  purple: "bg-purple-tint text-purple",
  red: "bg-red-tint text-red",
  accent: "bg-accent-tint text-accent",
  yellow: "bg-yellow-tint text-yellow",
};

export function Badge({ children, tone = "neutral", className, size = "sm" }: { children: React.ReactNode; tone?: Tone; className?: string; size?: "xs" | "sm" | "md" }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full font-medium whitespace-nowrap transition-colors duration-200", size === "xs" ? "px-2 py-0.5 text-[11px]" : size === "md" ? "px-3 py-1.5 text-[13px]" : "px-2.5 py-1 text-xs", tones[tone], className)}>
      {children}
    </span>
  );
}

const statusMeta: Record<string, { tone: Tone; label: string; Icon: typeof Briefcase }> = {
  HIRING: { tone: "blue", label: "Hiring", Icon: Briefcase },
  OPEN_TO_WORK: { tone: "green", label: "Open to work", Icon: Sparkles },
  RAISING: { tone: "orange", label: "Raising", Icon: TrendingUp },
  INVESTING: { tone: "purple", label: "Investing", Icon: Wallet },
  NETWORKING: { tone: "neutral", label: "Networking", Icon: Handshake },
};

export function StatusBadge({ status, size = "sm", showNetworking = false }: { status: string; size?: "xs" | "sm" | "md"; showNetworking?: boolean }) {
  const m = statusMeta[status] ?? statusMeta.NETWORKING;
  if (status === "NETWORKING" && !showNetworking) return null;
  return (
    <Badge tone={m.tone} size={size}>
      <m.Icon size={size === "xs" ? 11 : 13} />
      {m.label}
    </Badge>
  );
}
