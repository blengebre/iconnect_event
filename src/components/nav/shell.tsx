import { AppNav, Footer } from "./app-nav";
import { MobileTabBar } from "./nav-client";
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
    <div className="flex min-h-dvh flex-col">
      <AppNav />
      <main className={`mx-auto w-full flex-1 px-4 pb-24 pt-6 sm:px-6 md:pb-10 ${wide ? "max-w-7xl" : "max-w-6xl"}`}>{children}</main>
      {footer && <Footer />}
      {user && <MobileTabBar unread={unread} pendingMeetups={pendingMeetups} />}
    </div>
  );
}
