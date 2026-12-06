"use client";
import { useState } from "react";

/** Single-series bar chart: one hue, direct labels on hover, table fallback via title attributes. */
export function JoinsChart({ data }: { data: Array<{ label: string; value: number; iso: string }> }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const W = 560, H = 160, pad = 24, gap = 6;
  const bw = (W - pad * 2) / data.length - gap;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full" role="img" aria-label="New guests per day">
        {[0, 0.5, 1].map((t) => <line key={t} x1={pad} x2={W - pad} y1={pad + (H - pad * 2) * (1 - t)} y2={pad + (H - pad * 2) * (1 - t)} stroke="var(--separator)" strokeWidth={1} />)}
        {data.map((d, i) => {
          const h = ((H - pad * 2) * d.value) / max;
          const x = pad + i * (bw + gap);
          const y = H - pad - h;
          const on = hover === i;
          return (
            <g key={d.iso} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={x} y={pad} width={bw + gap} height={H - pad * 2} fill="transparent" />
              <rect x={x} y={y} width={bw} height={Math.max(h, d.value ? 3 : 0)} rx={5} fill="var(--accent)" opacity={on ? 1 : 0.9} aria-label={`${d.label}: ${d.value}`} />
              {on && <text x={x + bw / 2} y={y - 6} textAnchor="middle" fontSize={11} fill="var(--fg)" fontWeight={600}>{d.value}</text>}
              {(i % 4 === 1) && <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize={10} fill="var(--fg-tertiary)">{d.label}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const barTones = { accent: "bg-accent", gold: "bg-gold", emerald: "bg-emerald", ink: "bg-fg" } as const;

export function BreakdownBars({ data, total, empty = "Nothing here yet.", tone = "accent" }: { data: Array<{ label: string; value: number }>; total: number; empty?: string; tone?: keyof typeof barTones }) {
  if (!data.length || !total) return <p className="text-[14px] text-secondary">{empty}</p>;
  const max = Math.max(...data.map((d) => d.value));
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.label} className="text-[13px]">
          <div className="mb-1.5 flex items-center justify-between"><span className="font-semibold">{d.label}</span><span className="tabular-nums text-secondary"><b className="font-bold text-fg">{d.value}</b> · {Math.round((d.value / total) * 100)}%</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-sunken"><div className={`h-full rounded-full ${barTones[tone]}`} style={{ width: `${(d.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
