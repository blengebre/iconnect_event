"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Handshake, Check } from "lucide-react";
import { metByPass } from "@/actions/network";
import { KudosPicker } from "@/components/met-button";
import { firstName } from "@/lib/utils";

export function ScanMet({ passCode, name, already, meetingId }: { passCode: string; name: string; already: boolean; meetingId?: string | null }) {
  const [done, setDone] = useState(already);
  const [pending, start] = useTransition();
  const o = firstName(name);
  if (done) {
    return (
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-tint px-4 py-2 text-[15px] font-semibold text-emerald"><Check size={18} /> You met {o}</div>
        {meetingId && <div><KudosPicker meetingId={meetingId} name={o} given={null} /></div>}
      </div>
    );
  }
  return (
    <button type="button" disabled={pending} onClick={() => start(async () => { const r = await metByPass(passCode); if (r.error) toast.error(r.error); else { setDone(true); toast.success(`Confirmed — you met ${o}!`); } })}
      className="inline-flex h-12 items-center gap-2 rounded-full bg-gold px-6 text-[16px] font-bold text-ink active:scale-[0.98] disabled:opacity-60">
      <Handshake size={18} /> We met — confirm
    </button>
  );
}
