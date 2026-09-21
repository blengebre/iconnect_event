import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { Logo } from "./logo";
import { NavLinks, UserMenu } from "./nav-client";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme";

export async function AppNav({ transparent = false }: { transparent?: boolean }) {
  const user = await getCurrentUser();
  let unread = 0, pendingMeetups = 0;
  if (user) {
    [unread, pendingMeetups] = await Promise.all([
      db.message.count({ where: { recipientId: user.id, readAt: null } }),
      db.meetupRequest.count({ where: { toId: user.id, status: "PENDING" } }),
    ]);
  }
  return (
    <header className={`no-print ${transparent ? "absolute inset-x-0 top-0 z-40" : "sticky top-0 z-40 chrome border-b border-separator"}`}>
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Logo light={transparent} href={user ? "/home" : "/"} />
          {user && <NavLinks unread={unread} pendingMeetups={pendingMeetups} light={transparent} />}
        </div>
        <div className="flex items-center gap-2">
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
    <footer className="no-print mt-20 border-t border-separator">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-10 text-[13px] text-secondary sm:flex-row sm:px-6">
        <div className="flex items-center gap-2"><Logo /> <span className="text-tertiary">· Every guest, connected.</span></div>
        <div className="flex items-center gap-5">
          <Link href="/explore" className="hover:text-fg">Explore</Link>
          <Link href="/events/new" className="hover:text-fg">Host an event</Link>
          <span className="text-tertiary">Made in Addis Ababa</span>
        </div>
      </div>
    </footer>
  );
}
