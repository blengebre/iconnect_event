"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { logout } from "@/actions/auth";
import { CalendarDays, Compass, LogOut, MessageCircle, Settings, Users, UserRound, Handshake, Plus, CircleDashed } from "lucide-react";
import { ThemeToggle } from "@/components/theme";

const links = [
  { href: "/home", label: "Home", icon: CalendarDays },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/messages", label: "Messages", icon: MessageCircle, badge: "unread" as const },
  { href: "/groups", label: "Groups", icon: CircleDashed, badge: "groups" as const },
  { href: "/meetups", label: "Meetups", icon: Handshake, badge: "meetups" as const },
  { href: "/connections", label: "People", icon: Users },
];

export function NavLinks({ unread, pendingMeetups, groups = 0, light }: { unread: number; pendingMeetups: number; groups?: number; light?: boolean }) {
  const path = usePathname();
  return (
    <nav className="hidden items-center gap-1 md:flex">
      {links.map((l) => {
        const active = path === l.href || path.startsWith(l.href + "/");
        const count = l.badge === "unread" ? unread : l.badge === "meetups" ? pendingMeetups : l.badge === "groups" ? groups : 0;
        return (
          <Link key={l.href} href={l.href} className={cn(
            "relative rounded-[10px] px-3 py-2 text-[14px] font-medium transition-all duration-200 ease-out",
            light ? (active ? "bg-white/12 text-white shadow-sm" : "text-white/80 hover:bg-white/10 hover:text-white") : active ? "bg-fg text-bg" : "text-secondary hover:bg-sunken hover:text-fg"
          )}>
            {l.label}
            {count > 0 && <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-accent px-1 text-center text-[10px] font-semibold leading-[18px] text-white">{count > 99 ? "99+" : count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarNav({ unread, pendingMeetups, groups = 0 }: { unread: number; pendingMeetups: number; groups?: number }) {
  const path = usePathname();
  return (
    <nav className="space-y-0.5">
      {links.map((l) => {
        const active = path === l.href || path.startsWith(l.href + "/");
        const count = l.badge === "unread" ? unread : l.badge === "meetups" ? pendingMeetups : l.badge === "groups" ? groups : 0;
        return (
          <Link key={l.href} href={l.href} className={cn(
            "group flex items-center gap-3 rounded-2xl px-4 py-2.5 text-[15px] font-semibold transition-all duration-200 ease-out",
            active ? "bg-fg text-bg shadow-sm" : "text-secondary hover:bg-sunken hover:text-fg"
          )}>
            <l.icon size={18} strokeWidth={active ? 2.4 : 1.8} className={cn("transition-colors", active ? "text-accent" : "text-tertiary group-hover:text-secondary")} />
            <span className="flex-1">{l.label}</span>
            {count > 0 && <span className="min-w-[20px] rounded-full bg-accent px-1.5 py-0.5 text-center text-[11px] font-bold text-white">{count > 9 ? "9+" : count}</span>}
          </Link>
        );
      })}
      <Link href="/events/new" className="group relative mt-6 block overflow-hidden rounded-[22px] bg-accent p-5 text-white transition-transform duration-200 hover:scale-[1.02]">
        <span className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gold/90 transition-transform duration-500 group-hover:scale-125" aria-hidden />
        <span className="absolute -bottom-8 right-6 h-16 w-16 rounded-full bg-emerald transition-transform duration-500 group-hover:scale-110" aria-hidden />
        <span className="relative block font-display text-[20px] font-extrabold leading-[1.05] tracking-[-0.04em]">Host your<br />next event</span>
        <span className="relative mt-3 block max-w-[150px] text-[13px] leading-5 text-white/85">Invite page, QR poster and smart intros in two minutes.</span>
        <span className="relative mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-[#0f0e0d] shadow-sm transition-shadow duration-200 group-hover:shadow-md"><Plus size={13} strokeWidth={3} /> Create</span>
      </Link>
    </nav>
  );
}

export function MobileTabBar({ unread, pendingMeetups, groups = 0 }: { unread: number; pendingMeetups: number; groups?: number }) {
  const path = usePathname();
  return (
    <nav className="chrome fixed inset-x-0 bottom-0 z-40 border-t border-separator pb-[env(safe-area-inset-bottom)] md:hidden no-print">
      <div className="flex items-stretch justify-around">
        {links.map((l) => {
          const active = path === l.href || path.startsWith(l.href + "/");
          const count = l.badge === "unread" ? unread : l.badge === "meetups" ? pendingMeetups : l.badge === "groups" ? groups : 0;
          return (
            <Link key={l.href} href={l.href} className={cn(
              "relative flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-semibold transition-colors duration-200",
              active ? "text-accent" : "text-tertiary active:text-fg",
            )}>
              <l.icon size={22} strokeWidth={active ? 2.4 : 1.8} />
              {l.label}
              {count > 0 && <span className="absolute right-[calc(50%-18px)] top-1 min-w-[16px] rounded-full bg-accent px-1 text-center text-[10px] font-bold leading-4 text-white">{count}</span>}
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
      <button onClick={() => setOpen((o) => !o)} className="focus-ring rounded-full ring-2 ring-transparent transition-all duration-200 hover:ring-separator-strong" aria-label="Account menu">
        <Avatar name={user.name} src={user.image} size={34} />
      </button>
      {open && (
        <div className="animate-scale-in absolute right-0 top-12 w-64 origin-top-right overflow-hidden rounded-2xl border border-separator bg-elevated p-1.5 shadow-lg">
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
            <button className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14px] text-red transition-colors duration-150 hover:bg-red-tint"><LogOut size={16} /> Log out</button>
          </form>
        </div>
      )}
    </div>
  );
}

function MenuLink({ href, icon, children, onClick }: { href: string; icon: React.ReactNode; children: React.ReactNode; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[14px] text-fg transition-colors duration-150 hover:bg-sunken">
      <span className="text-tertiary">{icon}</span>{children}
    </Link>
  );
}
