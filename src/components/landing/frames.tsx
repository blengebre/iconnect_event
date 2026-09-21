import Image from "next/image";
import { cn } from "@/lib/utils";

/** A restrained phone frame: dark bezel, rounded screen, no fake notch theatrics. */
export function PhoneFrame({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("relative mx-auto w-[260px] sm:w-[300px]", className)}>
      <div className="rounded-[44px] bg-[#111] p-[10px] shadow-lg ring-1 ring-black/40">
        <div className="relative aspect-[390/844] overflow-hidden rounded-[34px] bg-white">
          <Image src={src} alt={alt} fill sizes="300px" priority={priority} className="object-cover object-top" />
          <div className="absolute left-1/2 top-2 h-[22px] w-[90px] -translate-x-1/2 rounded-full bg-[#111]" />
        </div>
      </div>
    </div>
  );
}

export function BrowserFrame({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-separator bg-elevated shadow-lg", className)}>
      <div className="flex items-center gap-1.5 border-b border-separator px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-separator-strong" /><span className="h-2.5 w-2.5 rounded-full bg-separator-strong" /><span className="h-2.5 w-2.5 rounded-full bg-separator-strong" />
        <span className="ml-3 h-5 flex-1 rounded-md bg-sunken" />
      </div>
      <div className="relative aspect-[1440/860]"><Image src={src} alt={alt} fill sizes="(max-width: 1024px) 100vw, 1100px" className="object-cover object-top" /></div>
    </div>
  );
}
