"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Animates a number from 0 to `value` once, on first mount. Later prop changes
 * update instantly (no re-animation on every navigation). SSR-safe: renders the
 * final value on the server, so no-JS and reduced-motion both see the real number.
 */
export function CountUp({ value, durationMs = 800, className, format }: {
  value: number;
  durationMs?: number;
  className?: string;
  format?: (n: number) => string;
}) {
  const fmt = format ?? ((n: number) => Math.round(n).toLocaleString());
  const [display, setDisplay] = useState(value);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) { setDisplay(value); return; }
    started.current = true;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || value <= 0) { setDisplay(value); return; }

    const start = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);

  return <span className={className}>{fmt(display)}</span>;
}
