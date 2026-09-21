"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendMessage } from "@/actions/social";
import { firstName } from "@/lib/utils";

export function IntroButton({ aId, aName, bId, bName, eventId, eventTitle, reason }: { aId: string; aName: string; bId: string; bName: string; eventId: string; eventTitle: string; reason: string }) {
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  return (
    <Button size="sm" variant={done ? "secondary" : "primary"} disabled={done} loading={pending} onClick={() => start(async () => {
      const why = reason ? ` ${reason.replace(/^You/, firstName(aName)).replace(/you're/g, "they're")}` : "";
      await sendMessage(aId, `Hi ${firstName(aName)}! Host here — you should meet ${bName} at ${eventTitle}.${why} Find them on the guest list and say hello.`, eventId);
      await sendMessage(bId, `Hi ${firstName(bName)}! Host here — you should meet ${aName} at ${eventTitle}. Find them on the guest list and say hello.`, eventId);
      setDone(true); toast.success(`Introduced ${firstName(aName)} and ${firstName(bName)}`);
    })}><Send size={14} /> {done ? "Introduced" : "Introduce them"}</Button>
  );
}
