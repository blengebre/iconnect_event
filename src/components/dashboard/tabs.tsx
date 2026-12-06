"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { BarChart3, Users, Megaphone, ListOrdered, Sparkles, IdCard, MessageCircleQuestion, CircleDashed } from "lucide-react";

const tabs = [
  { id: "", label: "Overview", icon: BarChart3 },
  { id: "/guests", label: "Guests", icon: Users },
  { id: "/intros", label: "Introductions", icon: Sparkles },
  { id: "/circles", label: "Circles", icon: CircleDashed },
  { id: "/questions", label: "Questions", icon: MessageCircleQuestion },
  { id: "/announcements", label: "Announcements", icon: Megaphone },
  { id: "/agenda", label: "Agenda", icon: ListOrdered },
  { id: "/badges", label: "Name badges", icon: IdCard },
];

export function DashboardTabs({ slug }: { slug: string }) {
  const path = usePathname();
  const base = `/dashboard/${slug}`;
  return (
    <nav className="no-scrollbar flex gap-1 overflow-x-auto rounded-full bg-sunken p-1">
      {tabs.map((t) => {
        const href = base + t.id;
        const active = t.id === "" ? path === base : path.startsWith(href);
        return <Link key={t.id} href={href} className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition", active ? "bg-fg text-bg" : "text-secondary hover:text-fg")}><t.icon size={15} /> {t.label}</Link>;
      })}
    </nav>
  );
}
