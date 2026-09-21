"use client";
import Link from "next/link";
import { ArrowLeft, Printer, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyField } from "@/components/event/share";

export function PrintBar({ slug, url }: { slug: string; url: string }) {
  return (
    <div className="no-print chrome sticky top-0 z-30 border-b border-separator">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-3 px-4 py-3">
        <Link href={`/dashboard/${slug}`} className="inline-flex items-center gap-1.5 text-[14px] text-secondary hover:text-fg"><ArrowLeft size={16} /> Dashboard</Link>
        <div className="min-w-[240px] flex-1"><CopyField value={url} /></div>
        <a href={`/api/qr?text=${encodeURIComponent(url)}&size=1024`} download={`${slug}-qr.png`} className="inline-flex"><Button type="button" variant="outline" size="sm"><Download size={15} /> QR PNG</Button></a>
        <Button type="button" size="sm" onClick={() => window.print()}><Printer size={15} /> Print poster</Button>
      </div>
    </div>
  );
}
