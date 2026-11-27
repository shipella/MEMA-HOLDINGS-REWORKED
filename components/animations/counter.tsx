/**
 * Counter — roll-up stat number (T11).
 *
 * Drop-in replacement for the inline `Counter` in `app/page.tsx`
 * (About stats: 350 Mbps · 6+ categories · 11+ years · 24/7).
 * - rAF + easeOutCubic roll-up, tabular-nums (`.tnum`)
 * - starts on first intersection, runs once
 * - prefers-reduced-motion: jumps straight to the final value
 *
 * Build-safe: no new deps.
 */

"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface CounterProps {
  /** Target value to count up to (must be finite, >= 0). */
  to: number;
  /** Suffix appended after the number, e.g. "+", "/7". */
  suffix?: string;
  /** Roll-up duration in ms. */
  duration?: number;
  className?: string;
}

/**
 * Animated stat number.
 * @example
 * <Counter to={350} suffix="" /> // Mbps max 5G
 * <Counter to={6} suffix="+" />  // agri categories
 */
export function Counter({ to, suffix = "", duration = 1400 }: CounterProps) {
  if (!Number.isFinite(to) || to < 0) {
    throw new Error("[Counter] `to` must be a finite number >= 0");
  }

  const ref = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const [val, setVal] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setVal(to);
        return;
      }
    } catch {
      /* matchMedia unavailable — fall through to animation */
    }
    const safeDuration =
      Number.isFinite(duration) && duration != null && duration > 0 ? duration : 1400;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / safeDuration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(eased * to));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visible, to, duration]);

  return (
    <span ref={ref} className={cn("counter tnum")}>
      {val.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

export default Counter;
export type { CounterProps };
