import { AppNav, Footer } from "./app-nav";
import { MobileTabBar, SidebarNav } from "./nav-client";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

/** Standard page shell: sticky nav, content container, mobile tab bar for signed-in users. */
export async function Shell({ children, wide = false, footer = true }: { children: React.ReactNode; wide?: boolean; footer?: boolean }) {
  const user = await getCurrentUser();
  let unread = 0, pendingMeetups = 0;
  if (user) {
    [unread, pendingMeetups] = await Promise.all([
      db.message.count({ where: { recipientId: user.id, readAt: null } }),
      db.meetupRequest.count({ where: { toId: user.id, status: "PENDING" } }),
    ]);
  }
  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f1ea] text-[#1d1714]">
      <AppNav />
      {user ? (
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 px-4 pb-24 pt-4 sm:px-6 lg:gap-6 lg:pb-10">
          <aside className="hidden w-[220px] shrink-0 rounded-[18px] border border-[#d9cdb9] bg-[#f2ece3] p-3 lg:block">
            <SidebarNav unread={unread} pendingMeetups={pendingMeetups} />
          </aside>
          <main className={`flex-1 ${wide ? "max-w-[1200px]" : "max-w-[1100px]"}`}>{children}</main>
        </div>
      ) : (
        <main className={`mx-auto w-full flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-10 ${wide ? "max-w-[1280px]" : "max-w-[1180px]"}`}>{children}</main>
      )}
      {footer && <Footer />}
      {user && <MobileTabBar unread={unread} pendingMeetups={pendingMeetups} />}
    </div>
  );
}
