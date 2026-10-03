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
          <Link key={l.href} href={l.href} className={cn(
            "relative rounded-[10px] px-3 py-2 text-[14px] font-medium transition-all duration-150 ease-out",
            light ? (active ? "bg-white/12 text-white shadow-sm" : "text-white/80 hover:bg-white/10 hover:text-white") : active ? "bg-[#efe7dd] text-[#1d1714] shadow-[0_1px_0_rgba(29,23,20,0.02)]" : "text-[#5d544d] hover:bg-[#f0e9df] hover:text-[#1d1714]"
          )}>
            {l.label}
            {count > 0 && <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#5d725d] px-1 text-center text-[10px] font-semibold leading-[18px] text-white">{count > 99 ? "99+" : count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarNav({ unread, pendingMeetups }: { unread: number; pendingMeetups: number }) {
  const path = usePathname();
  return (
    <nav className="space-y-2">
      {links.map((l) => {
        const active = path === l.href || path.startsWith(l.href + "/");
        const count = l.badge === "unread" ? unread : l.badge === "meetups" ? pendingMeetups : 0;
        return (
          <Link key={l.href} href={l.href} className={cn(
            "group flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[15px] font-medium transition-all duration-150 ease-out",
            active ? "bg-[#f1e5d8] text-[#1d1714] shadow-[0_1px_0_rgba(29,23,20,0.02)]" : "text-[#5d544d] hover:bg-[#efe8df] hover:text-[#1d1714]"
          )}>
            <span className={cn("inline-flex h-6 w-6 items-center justify-center rounded-md", active ? "bg-white/80 text-[#5d725d]" : "text-[#6e655f] group-hover:text-[#1d1714]")}>
              <l.icon size={15} />
            </span>
            <span className="flex-1">{l.label}</span>
            {count > 0 && <span className="rounded-full bg-[#5d725d] px-1.5 py-0.5 text-[10px] font-semibold text-white">{count > 9 ? "9+" : count}</span>}
          </Link>
        );
      })}
      <div className="mt-6 rounded-[18px] border border-[#d9cdb9] bg-[#f3eee7] p-4 text-[#3f382f]">
        <div className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-[#1d1714]">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#e4ebdf] text-[#5d725d]">✦</span>
          Build your network
        </div>
        <p className="text-[13px] leading-5 text-[#605850]">Connect with professionals, attend events and grow your community.</p>
        <Link href="/explore" className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium text-[#1d1714] hover:text-[#5d725d]">Learn more <span aria-hidden>→</span></Link>
      </div>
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
