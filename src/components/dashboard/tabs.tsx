"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { BarChart3, Users, Megaphone, ListOrdered, Sparkles, IdCard } from "lucide-react";

const tabs = [
  { id: "", label: "Overview", icon: BarChart3 },
  { id: "/guests", label: "Guests", icon: Users },
  { id: "/intros", label: "Introductions", icon: Sparkles },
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
        return <Link key={t.id} href={href} className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition", active ? "bg-elevated text-fg shadow-sm" : "text-secondary hover:text-fg")}><t.icon size={15} /> {t.label}</Link>;
      })}
    </nav>
  );
}
