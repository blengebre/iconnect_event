"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { checkInByPass } from "@/actions/events";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";

export function CheckInButton({ passCode, slug, isSelf }: { passCode: string; slug: string; isSelf: boolean }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button size="lg" className="w-full" loading={pending} onClick={() => start(async () => {
      const r = await checkInByPass(passCode);
      if (r?.error) toast.error(r.error); else { toast.success("Checked in!"); router.push(isSelf ? `/e/${slug}?checkedin=1` : `/dashboard/${slug}/guests`); }
    })}><Check size={18} /> {isSelf ? "Check me in" : "Check in this guest"}</Button>
  );
}
