import { requireUser } from "@/lib/auth";
import { Shell } from "@/components/nav/shell";
import { Card } from "@/components/ui/card";
import { logout } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme";
import { PasswordForm } from "@/components/password-form";
import { TelegramLinkPanel } from "@/components/telegram-link";
import { db } from "@/lib/db";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser("/me/settings");
  const telegram = await db.telegramAccount.findUnique({ where: { userId: user.id }, select: { username: true, notificationsEnabled: true } });
  return (
    <Shell>
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="font-display text-[40px] font-extrabold tracking-[-0.04em]">Settings</h1>
        <Card className="divide-y divide-separator">
          <Row label="Email" value={user.email} />
          <Row label="Sign-in methods" value={[user.passwordHash && "Email", user.googleId && "Google"].filter(Boolean).join(" · ") || "—"} />
          <Row label="Appearance" value={<ThemeToggle />} />
          <Row label="Member since" value={user.createdAt.toLocaleDateString("en-US", { month: "long", year: "numeric" })} />
        </Card>
        <Card className="p-5">
          <h2 className="text-[17px] font-semibold">Password</h2>
          <p className="mb-4 mt-1 text-[14px] text-secondary">{user.passwordHash ? "Changing your password keeps you signed in here." : "You signed up with a social account. Set a password to also log in with email."}</p>
          <PasswordForm hasPassword={Boolean(user.passwordHash)} />
        </Card>
        <Card className="p-5">
          <TelegramLinkPanel account={telegram} configured={Boolean(process.env.TELEGRAM_BOT_USERNAME)} />
        </Card>
        <Card className="p-5">
          <h2 className="text-[17px] font-semibold">Session</h2>
          <p className="mt-1 text-[14px] text-secondary">Log out of iConnect on this device.</p>
          <form action={logout} className="mt-4"><Button variant="outline">Log out</Button></form>
        </Card>
      </div>
    </Shell>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="flex items-center justify-between px-5 py-4 text-[15px]"><span className="text-secondary">{label}</span><span className="font-medium">{value}</span></div>;
}
