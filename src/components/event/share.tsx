"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ShareButton({ url, title, text, variant = "secondary", size = "md", label = "Share" }: { url: string; title: string; text?: string; variant?: "secondary" | "outline" | "ghost" | "white" | "primary"; size?: "sm" | "md" | "lg"; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try { await navigator.share({ title, text, url }); return; } catch { /* cancelled */ }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Invite link copied");
    setTimeout(() => setCopied(false), 1800);
  }
  return <Button type="button" variant={variant} size={size} onClick={share}>{copied ? <Check size={16} /> : <Share2 size={16} />} {copied ? "Copied" : label}</Button>;
}

export function CopyField({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-separator-strong bg-elevated p-1.5 pl-4">
      <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-secondary">{value}</span>
      <Button type="button" size="sm" variant="secondary" onClick={async () => { await navigator.clipboard.writeText(value); setCopied(true); toast.success("Copied"); setTimeout(() => setCopied(false), 1500); }}>
        {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
