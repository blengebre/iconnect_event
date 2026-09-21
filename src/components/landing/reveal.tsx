"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

/**
 * Gentle scroll reveal: fade + 20px rise, once, staggered by `delay`.
 * A 2.5s fallback forces content visible even if the intersection observer
 * never fires (slow devices, print, odd scroll containers).
 */
export function Reveal({ children, delay = 0, className, as = "div" }: { children: React.ReactNode; delay?: number; className?: string; as?: "div" | "section" | "li" | "figure" }) {
  const reduce = useReducedMotion();
  const [forced, setForced] = useState(false);
  useEffect(() => { const t = setTimeout(() => setForced(true), 2500); return () => clearTimeout(t); }, []);
  const M = motion[as];
  const shown = { opacity: 1, y: 0 };
  return (
    <M className={className} initial={reduce ? false : { opacity: 0, y: 20 }} whileInView={shown} animate={forced ? shown : undefined} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: forced ? 0 : delay }}>
      {children}
    </M>
  );
}
