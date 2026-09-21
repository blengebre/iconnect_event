"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { checkInByPass } from "@/actions/events";
import { Button } from "@/components/ui/button";
import { MapPinCheck } from "lucide-react";

export function SelfCheckIn({ passCode, slug }: { passCode: string; slug: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button size="sm" variant="secondary" loading={pending} onClick={() => start(async () => {
      const r = await checkInByPass(passCode);
      if (r?.error) toast.error(r.error); else { toast.success("Checked in. Welcome!"); router.refresh(); router.push(`/e/${slug}`); }
    })}><MapPinCheck size={15} /> I&apos;m here — check me in</Button>
  );
}
