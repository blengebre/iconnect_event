import Link from "next/link";
import { Bell } from "lucide-react";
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
    <header className={`no-print ${transparent ? "absolute inset-x-0 top-0 z-40" : "sticky top-0 z-40 border-b border-[#d9cdb9] bg-[#f7f2eb]/95 backdrop-blur-sm"}`}>
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-4 lg:gap-6">
          <Logo light={transparent} href={user ? "/home" : "/"} />
        </div>

        <div className="flex items-center gap-3">
          {!transparent && user && (
            <button type="button" aria-label="Notifications" className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#d9cdb9] bg-[#f2eadf] text-[#352f2b] transition hover:bg-[#eae0d3]">
              <Bell size={16} />
              {unread > 0 && <span className="absolute -right-1 -top-1 min-w-[16px] rounded-full bg-[#5d725d] px-1 text-center text-[10px] font-semibold leading-[16px] text-white">{unread > 9 ? "9+" : unread}</span>}
            </button>
          )}

          {!transparent && <ThemeToggle className="hidden sm:inline-flex" />}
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
    <footer className="no-print mt-20 border-t border-[#d9cdb9] bg-[#f7f2eb]">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-4 px-4 py-10 text-[13px] text-[#5d544d] sm:flex-row sm:px-6">
        <div className="flex items-center gap-2"><Logo /> <span className="text-[#857a72]">· Every guest, connected.</span></div>
        <div className="flex items-center gap-5">
          <Link href="/explore" className="hover:text-[#1d1714]">Explore</Link>
          <Link href="/events/new" className="hover:text-[#1d1714]">Host an event</Link>
          <span className="text-[#857a72]">Made in Addis Ababa</span>
        </div>
      </div>
    </footer>
  );
}
