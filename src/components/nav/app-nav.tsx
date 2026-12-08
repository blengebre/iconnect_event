import Link from "next/link";
import { Bell, Plus } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Logo } from "./logo";
import { UserMenu } from "./nav-client";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme";

export async function AppNav({ transparent = false }: { transparent?: boolean }) {
  const user = await getCurrentUser();
  let unread = 0;
  if (user) {
    unread = await db.message.count({ where: { recipientId: user.id, readAt: null } });
  }
  return (
    <header className={`no-print ${transparent ? "absolute inset-x-0 top-0 z-40" : "chrome sticky top-0 z-40 border-b border-separator"}`}>
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-4 lg:gap-6">
          <Logo light={transparent} href={user ? "/home" : "/"} />
        </div>

        <div className="flex items-center gap-2.5">
          {!transparent && user && (
            <span className="hidden sm:contents"><Button href="/events/new" size="sm"><Plus size={15} strokeWidth={2.6} /> Create event</Button></span>
          )}
          {!transparent && user && (
            <Link href="/messages" aria-label="Messages" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-fg transition-colors duration-200 hover:bg-sunken">
              <Bell size={17} />
              {unread > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-[18px] rounded-full bg-accent px-1 text-center text-[10px] font-bold leading-[18px] text-white ring-2 ring-elevated">{unread > 9 ? "9+" : unread}</span>}
            </Link>
          )}

          {!transparent && <span className="hidden sm:contents"><ThemeToggle /></span>}
          {user ? (
            <UserMenu user={{ name: user.name, image: user.image, email: user.email }} />
          ) : (
            <>
              <Button href="/login" variant={transparent ? "ghost" : "ghost"} size="sm" className={transparent ? "text-white hover:bg-white/15" : ""}>Log in</Button>
              <Button href="/signup" variant={transparent ? "white" : "primary"} size="sm">Get started</Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="no-print mt-20 bg-[#0f0e0d] text-white">
      <div className="tricolor h-1.5" />
      <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-3"><Logo light /> <span className="text-[14px] text-white/50">Every guest, connected.</span></div>
          <div className="flex items-center gap-8 text-[14px] font-medium text-white/60">
            <Link href="/explore" className="transition-colors hover:text-white">Explore</Link>
            <Link href="/events/new" className="transition-colors hover:text-white">Host an event</Link>
            <span className="text-white/30">Made in Addis Ababa</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
