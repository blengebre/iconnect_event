import Image from "next/image";
import { cn, initials } from "@/lib/utils";

const palette = ["bg-blue-tint text-blue", "bg-green-tint text-green", "bg-orange-tint text-orange", "bg-purple-tint text-purple", "bg-accent-tint text-accent", "bg-yellow-tint text-yellow"];

export function Avatar({ name, src, size = 40, className, ring }: { name: string; src?: string | null; size?: number; className?: string; ring?: boolean }) {
  const idx = name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length;
  const base = cn("relative inline-block shrink-0 overflow-hidden rounded-full align-middle select-none transition-transform duration-200", ring && "ring-2 ring-elevated", className);
  if (src) {
    return (
      <span className={base} style={{ width: size, height: size }}>
        <Image src={src} alt={name} width={size} height={size} className="h-full w-full object-cover" />
      </span>
    );
  }
  return (
    <span className={cn(base, "inline-flex items-center justify-center font-semibold", palette[idx])} style={{ width: size, height: size, fontSize: Math.max(11, size * 0.38) }}>
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ people, size = 28, max = 4 }: { people: Array<{ name: string; image?: string | null }>; size?: number; max?: number }) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <span className="inline-flex items-center">
      {shown.map((p, i) => (
        <span key={i} className="inline-flex" style={{ marginLeft: i ? -size * 0.3 : 0 }}>
          <Avatar name={p.name} src={p.image} size={size} ring />
        </span>
      ))}
      {rest > 0 && (
        <span className="ml-[-8px] inline-flex items-center justify-center rounded-full bg-sunken text-secondary font-medium ring-2 ring-elevated" style={{ width: size, height: size, fontSize: size * 0.36 }}>
          +{rest}
        </span>
      )}
    </span>
  );
}
