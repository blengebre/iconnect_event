"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { logout } from "@/actions/auth";
import { CalendarDays, Compass, LogOut, MessageCircle, Settings, Users, UserRound, Handshake, Plus } from "lucide-react";
import { ThemeToggle } from "@/components/theme";

const links = [
  { href: "/home", label: "Home", icon: CalendarDays },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/messages", label: "Messages", icon: MessageCircle, badge: "unread" as const },
  { href: "/meetups", label: "Meetups", icon: Handshake, badge: "meetups" as const },
  { href: "/connections", label: "People", icon: Users },
];

export function NavLinks({ unread, pendingMeetups, light }: { unread: number; pendingMeetups: number; light?: boolean }) {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {links.map((l) => {
        const active = path === l.href || path.startsWith(l.href + "/");
        const count = l.badge === "unread" ? unread : l.badge === "meetups" ? pendingMeetups : 0;
        return (
          <Link key={l.href} href={l.href} className={cn("relative rounded-full px-3 py-1.5 text-[14px] font-medium transition", light ? (active ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/15 hover:text-white") : active ? "bg-sunken text-fg" : "text-secondary hover:bg-sunken hover:text-fg")}>
            {l.label}
            {count > 0 && <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-red px-1 text-center text-[10px] font-semibold leading-[18px] text-white">{count > 99 ? "99+" : count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileTabBar({ unread, pendingMeetups }: { unread: number; pendingMeetups: number }) {
  const path = usePathname();
  return (
    <nav className="chrome fixed inset-x-0 bottom-0 z-40 border-t border-separator pb-[env(safe-area-inset-bottom)] md:hidden no-print">
      <div className="flex items-stretch justify-around">
        {links.map((l) => {
          const active = path === l.href || path.startsWith(l.href + "/");
          const count = l.badge === "unread" ? unread : l.badge === "meetups" ? pendingMeetups : 0;
          return (
            <Link key={l.href} href={l.href} className={cn("relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium", active ? "text-accent" : "text-secondary")}>
              <l.icon size={22} strokeWidth={active ? 2.4 : 2} />
              {l.label}
              {count > 0 && <span className="absolute right-[calc(50%-18px)] top-1 min-w-[16px] rounded-full bg-red px-1 text-center text-[10px] font-semibold leading-4 text-white">{count}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function UserMenu({ user }: { user: { name: string; image?: string | null; email: string } }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((o) => !o)} className="focus-ring rounded-full ring-2 ring-transparent transition hover:ring-separator-strong" aria-label="Account menu">
        <Avatar name={user.name} src={user.image} size={34} />
      </button>
      {open && (
        <div className="animate-fade-up absolute right-0 top-12 w-64 overflow-hidden rounded-2xl border border-separator bg-elevated p-1.5 shadow-lg">
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar name={user.name} src={user.image} size={38} />
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold">{user.name}</div>
              <div className="truncate text-[12px] text-secondary">{user.email}</div>
            </div>
          </div>
          <div className="my-1 h-px bg-separator" />
          <MenuLink href="/me" icon={<UserRound size={16} />} onClick={() => setOpen(false)}>My profile</MenuLink>
          <MenuLink href="/me/events" icon={<CalendarDays size={16} />} onClick={() => setOpen(false)}>Events I host</MenuLink>
          <MenuLink href="/events/new" icon={<Plus size={16} />} onClick={() => setOpen(false)}>Create an event</MenuLink>
          <MenuLink href="/me/settings" icon={<Settings size={16} />} onClick={() => setOpen(false)}>Settings</MenuLink>
          <div className="my-1 h-px bg-separator" />
          <div className="flex items-center justify-between px-3 py-1.5 text-[13px] text-secondary">Appearance <ThemeToggle /></div>
          <form action={logout}>
            <button className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14px] text-red hover:bg-red-tint"><LogOut size={16} /> Log out</button>
          </form>
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, icon, children, onClick }: { href: string; icon: React.ReactNode; children: React.ReactNode; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[14px] text-fg hover:bg-sunken">
      <span className="text-secondary">{icon}</span>{children}
    </Link>
  );
}
