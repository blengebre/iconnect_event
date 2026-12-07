import { AppNav, Footer } from "./app-nav";
import { MobileTabBar, SidebarNav } from "./nav-client";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { groupUnreadCount } from "@/lib/groups";
import { getUnreadCount } from "@/lib/notifications";

/** Standard page shell: sticky nav, content container, mobile tab bar for signed-in users. */
export async function Shell({ children, wide = false, footer = true }: { children: React.ReactNode; wide?: boolean; footer?: boolean }) {
  const user = await getCurrentUser();
  let unread = 0, pendingMeetups = 0, groups = 0, notifs = 0;
  if (user) {
    [unread, pendingMeetups, groups, notifs] = await Promise.all([
      db.message.count({ where: { recipientId: user.id, readAt: null } }),
      db.meetupRequest.count({ where: { toId: user.id, status: "PENDING" } }),
      groupUnreadCount(user.id),
      getUnreadCount(user.id),
    ]);
  }
  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <AppNav />
      {user ? (
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 px-4 pb-24 pt-6 sm:px-6 lg:gap-8 lg:pb-10">
          <aside className="no-print hidden w-[212px] shrink-0 lg:block">
            <div className="sticky top-[88px]">
              <SidebarNav unread={unread} pendingMeetups={pendingMeetups} groups={groups} notifs={notifs} />
            </div>
          </aside>
          <main className={`flex-1 ${wide ? "max-w-[1200px]" : "max-w-[1100px]"}`}>{children}</main>
        </div>
      ) : (
        <main className={`mx-auto w-full flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-10 ${wide ? "max-w-[1280px]" : "max-w-[1180px]"}`}>{children}</main>
      )}
      {footer && <Footer />}
      {user && <MobileTabBar unread={unread} pendingMeetups={pendingMeetups} groups={groups} notifs={notifs} />}
    </div>
  );
}
