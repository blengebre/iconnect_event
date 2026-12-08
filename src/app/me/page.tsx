import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { Shell } from "@/components/nav/shell";
import { ProfileForm } from "@/components/profile-form";
import { Eye } from "lucide-react";
import { profileStrength } from "@/lib/gamification";
import { StrengthMeter } from "@/components/badges";

export const metadata = { title: "My profile" };

export default async function MePage() {
  const user = await requireUser("/me");
  return (
    <Shell>
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h1 className="font-display text-[32px] font-extrabold tracking-[-0.04em] sm:text-[40px]">My profile</h1>
            <p className="mt-1 text-[15px] text-secondary">Update once, reused at every event you join.</p>
          </div>
          <Link href={`/u/${user.id}`} className="inline-flex items-center gap-1.5 text-[14px] font-medium text-accent hover:underline"><Eye size={16} /> Preview</Link>
        </div>
        <div className="mb-8 rounded-3xl border border-separator bg-elevated p-5"><StrengthMeter {...profileStrength(user)} /></div>
        <ProfileForm user={user} mode="edit" />
      </div>
    </Shell>
  );
}
