import { requireOnboardedUser } from "@/lib/auth";
import { Shell } from "@/components/nav/shell";
import { Card, EmptyState } from "@/components/ui/card";
import { getNotifications } from "@/lib/notifications";
import { NotificationList } from "@/components/notifications/notification-list";
import { Bell } from "lucide-react";

export const metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireOnboardedUser("/notifications");
  const notifications = await getNotifications(user.id, 50);

  return (
    <Shell>
      <div className="mx-auto max-w-[680px]">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="eyebrow text-accent">Stay in the loop</p>
            <h1 className="mt-2 text-[36px] font-extrabold leading-[0.95] tracking-[-0.04em] sm:text-[44px]">Notifications</h1>
          </div>
        </div>
        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell size={22} />}
            title="All caught up"
            body="When someone sends you kudos, confirms a meeting, or your circle is matched, you'll see it here."
          />
        ) : (
          <Card className="divide-y divide-separator overflow-hidden">
            <NotificationList initial={notifications} />
          </Card>
        )}
      </div>
    </Shell>
  );
}
