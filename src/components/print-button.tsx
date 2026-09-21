"use client";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton({ label = "Print", size = "sm", variant = "outline" }: { label?: string; size?: "sm" | "md" | "lg"; variant?: "outline" | "primary" | "secondary" }) {
  return <Button type="button" variant={variant} size={size} onClick={() => window.print()}><Printer size={15} /> {label}</Button>;
}
