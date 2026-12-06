"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Shuffle } from "lucide-react";
import { swapPick } from "@/actions/five";
import { firstName } from "@/lib/utils";

export function SwapButton({ eventId, targetId, name }: { eventId: string; targetId: string; name: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button type="button" disabled={pending} title={`Swap ${firstName(name)} for someone else`}
      onClick={() => start(async () => {
        const r = await swapPick(eventId, targetId);
        if (r.error) return void toast.error(r.error);
        toast.success(`Swapped ${firstName(name)} — here's someone new.`);
        router.refresh();
      })}
      className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-tertiary transition hover:bg-sunken hover:text-fg disabled:opacity-50">
      <Shuffle size={14} /> {pending ? "Swapping…" : "Swap"}
    </button>
  );
}
