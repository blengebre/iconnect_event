"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Search, Check, UserX, ScanLine } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { removeGuest, setCheckedIn } from "@/actions/events";
import { cn } from "@/lib/utils";

type Row = { id: string; userId: string; name: string; image?: string | null; headline?: string | null; title?: string | null; company?: string | null; status: string; roles: string[]; intent?: string | null; joinedAt: string; checkedInAt: string | null; passCode: string; isOrganizer: boolean; answers?: Array<{ label: string; answer: string }>; seeking?: string; offering?: string; goal?: string; returning?: string };

export function GuestTable({ rows, slug }: { rows: Row[]; slug: string }) {
  const [q, setQ] = useState("");
  const [only, setOnly] = useState<"all" | "in" | "out">("all");
  const [pending, start] = useTransition();
  const list = useMemo(() => rows.filter((r) => (only === "all" || (only === "in" ? r.checkedInAt : !r.checkedInAt)) && (!q || [r.name, r.headline, r.company, r.title, r.intent, r.seeking, r.offering, ...(r.answers ?? []).map((a) => a.answer)].filter(Boolean).join(" ").toLowerCase().includes(q.toLowerCase()))), [rows, q, only]);
  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1"><Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-tertiary" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search guests" className="input pl-10" /></div>
        <div className="flex rounded-full bg-sunken p-1 text-[13px] font-medium">{(["all", "in", "out"] as const).map((k) => <button key={k} onClick={() => setOnly(k)} className={cn("rounded-full px-3.5 py-1.5", only === k ? "bg-elevated shadow-sm" : "text-secondary")}>{k === "all" ? "All" : k === "in" ? "Checked in" : "Not yet"}</button>)}</div>
      </div>
      <div className="overflow-hidden rounded-3xl border border-separator bg-elevated">
        <ul className="divide-y divide-separator">
          {list.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Link href={`/u/${r.userId}?event=${slug}`}><Avatar name={r.name} src={r.image} size={40} /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><Link href={`/u/${r.userId}?event=${slug}`} className="text-[15px] font-medium hover:underline">{r.name}</Link><StatusBadge status={r.status} size="xs" />{r.isOrganizer && <Badge size="xs" tone="accent">Host</Badge>}{r.returning && <span data-returning-chip title="Came to your events before" className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-bold text-secondary">{r.returning}</span>}{r.roles.slice(0, 2).map((x) => <Badge key={x} size="xs">{x}</Badge>)}</div>
                <div className="truncate text-[13px] text-secondary">{r.headline || [r.title, r.company].filter(Boolean).join(" · ")}{r.intent ? ` — “${r.intent}”` : ""}</div>
                {(r.seeking || r.offering || r.goal) && <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[12px]">{r.seeking && <span><b className="text-accent">Seeking</b> <span className="text-secondary">{r.seeking}</span></span>}{r.offering && <span><b className="text-emerald">Offering</b> <span className="text-secondary">{r.offering}</span></span>}{r.goal && <span className="text-tertiary">{r.goal}</span>}</div>}
                {r.answers && r.answers.length > 0 && <div className="mt-1.5 flex flex-wrap gap-1.5">{r.answers.map((a) => <span key={a.label} title={a.label} className="max-w-full truncate rounded-full bg-sunken px-2 py-0.5 text-[11px]"><span className="text-tertiary">{a.label.length > 28 ? a.label.slice(0, 27) + "…" : a.label}</span> <b>{a.answer}</b></span>)}</div>}
              </div>
              <div className="text-[12px] text-tertiary">Joined {new Date(r.joinedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
              <div className="flex items-center gap-1.5">
                <Link href={`/checkin/${r.passCode}`} title="Open check-in page" className="rounded-full p-2 text-secondary hover:bg-sunken hover:text-fg"><ScanLine size={16} /></Link>
                <button disabled={pending} onClick={() => start(async () => { await setCheckedIn(r.id, !r.checkedInAt); toast.success(r.checkedInAt ? `${r.name} marked not here` : `${r.name} checked in`); })}
                  className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition", r.checkedInAt ? "bg-green-tint text-green" : "bg-sunken text-secondary hover:text-fg")}>
                  <Check size={14} /> {r.checkedInAt ? `In · ${new Date(r.checkedInAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "Check in"}
                </button>
                {!r.isOrganizer && <button disabled={pending} title="Remove guest" onClick={() => { if (confirm(`Remove ${r.name} from this event?`)) start(async () => { await removeGuest(r.id); toast(`${r.name} removed`); }); }} className="rounded-full p-2 text-tertiary hover:bg-red-tint hover:text-red"><UserX size={16} /></button>}
              </div>
            </li>
          ))}
          {list.length === 0 && <li className="p-8 text-center text-[14px] text-secondary">No guests match.</li>}
        </ul>
      </div>
    </div>
  );
}
