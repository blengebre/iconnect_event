"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setGroupHidden } from "@/actions/circles";

export function HideGroupButton({ circleId, hidden, after }: { circleId: string; hidden: boolean; after?: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <Button type="button" size="sm" variant={hidden ? "secondary" : "ghost"} loading={pending} onClick={() => start(async () => {
      const r = await setGroupHidden(circleId, !hidden);
      if (r.error) return void toast.error(r.error);
      toast.success(hidden ? "Back in your groups" : "Hidden. Find it under Hidden groups.");
      if (after) router.push(after); else router.refresh();
    })}>
      {hidden ? <><Eye size={14} /> Show again</> : <><EyeOff size={14} /> Hide group</>}
    </Button>
  );
}
