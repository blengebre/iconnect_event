import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { parseList, cn } from "@/lib/utils";
import { MapPin, Sparkles } from "lucide-react";
import { SeekOfferView } from "@/components/so/seek-offer-view";
import type { SOItem } from "@/lib/constants";

export type PersonData = {
  id: string; name: string; image?: string | null; headline?: string | null; title?: string | null; company?: string | null;
  city?: string | null; status: string; roles: string; interests: string;
};

export function PersonCard({ person, href, match, highlightInterests = [], checkedIn, isYou, footer, compact, so }: {
  person: PersonData; href?: string; match?: { score: number; label: string; reasons: string[] }; highlightInterests?: string[]; checkedIn?: boolean; isYou?: boolean; footer?: React.ReactNode; compact?: boolean;
  so?: { seeking: SOItem[]; offering: SOItem[]; highlightSeek?: string[]; highlightOffer?: string[] };
}) {
  const roles = parseList(person.roles).slice(0, compact ? 1 : 2);
  const interests = parseList(person.interests);
  const subtitle = person.headline || [person.title, person.company].filter(Boolean).join(" · ");
  const inner = (
    <>
      <div className="flex items-start gap-3.5">
        <div className="relative">
          <Avatar name={person.name} src={person.image} size={52} />
          {checkedIn && <span title="Checked in" className="absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-elevated bg-green" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="truncate text-[16px] font-bold">{person.name}{isYou && <span className="ml-1.5 text-[12px] font-normal text-tertiary">(you)</span>}</h3>
            <StatusBadge status={person.status} size="xs" />
          </div>
          {subtitle && <p className="mt-0.5 line-clamp-2 text-[14px] text-secondary">{subtitle}</p>}
          <div className="mt-2 flex flex-wrap gap-1.5">
            {roles.map((r) => <Badge key={r} size="xs">{r}</Badge>)}
            {interests.slice(0, compact ? 2 : 3).map((i) => <Badge key={i} size="xs" tone={highlightInterests.includes(i) ? "accent" : "neutral"}>{i}</Badge>)}
            {person.city && !compact && <span className="inline-flex items-center gap-0.5 text-[11px] text-tertiary"><MapPin size={11} /> {person.city}</span>}
          </div>
        </div>
        {match && (
          <div className="shrink-0 text-right">
            <div className={cn("numeral tabular-nums", compact ? "text-[20px]" : "text-[26px]", match.score >= 55 ? "text-accent" : "text-fg")}>{match.score}%</div>
            {!compact && <div className="text-[11px] text-secondary">{match.label}</div>}
          </div>
        )}
      </div>
      {match && match.reasons.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-separator pt-3">
          {match.reasons.map((r) => <li key={r} className="flex items-start gap-1.5 text-[13px] text-secondary"><Sparkles size={13} className="mt-0.5 shrink-0 text-accent" /> {r}</li>)}
        </ul>
      )}
      {so && (so.seeking.length > 0 || so.offering.length > 0) && <div className="mt-3"><SeekOfferView compact seeking={so.seeking} offering={so.offering} highlightSeek={so.highlightSeek} highlightOffer={so.highlightOffer} /></div>}
      {footer && <div className="mt-3">{footer}</div>}
    </>
  );
  const cls = "block rounded-3xl border border-separator bg-elevated p-4 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-md focus-ring";
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}
