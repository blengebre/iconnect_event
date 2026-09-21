import { requireUser, safeNext } from "@/lib/auth";
import { ProfileForm } from "@/components/profile-form";
import { Logo } from "@/components/nav/logo";

export const metadata = { title: "Set up your profile" };

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser(`/onboarding?next=${encodeURIComponent(sp.next ?? "/home")}`);
  const next = safeNext(sp.next, "/home");
  return (
    <div className="min-h-dvh">
      <div className="mx-auto flex max-w-xl items-center justify-between px-6 py-5"><Logo /><span className="text-[13px] text-tertiary">Takes about a minute</span></div>
      <div className="mx-auto max-w-xl px-6 pb-24">
        <ProfileForm user={user} mode="onboarding" next={next} />
      </div>
    </div>
  );
}
