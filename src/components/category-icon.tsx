import { Cpu, TrendingUp, PenTool, PartyPopper, Coffee, GraduationCap, Leaf, Footprints, Music, Globe, MapPin } from "lucide-react";

const icons: Record<string, typeof Cpu> = {
  tech: Cpu, business: TrendingUp, design: PenTool, social: PartyPopper, culture: Coffee, education: GraduationCap,
  health: Leaf, outdoors: Footprints, arts: Music, impact: Globe,
};

export function CategoryIcon({ id, size = 14, className }: { id: string; size?: number; className?: string }) {
  const Icon = icons[id] ?? MapPin;
  return <Icon size={size} className={className} aria-hidden />;
}
