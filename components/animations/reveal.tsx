/**
 * Reveal — IntersectionObserver scroll-in (T11).
 *
 * meng-to `animation-on-scroll`:
 * - observes once (`whileInView once` equivalent without framer-motion)
 * - fade-up entrance, 0.6s + premium ease
 * - SSR-safe: renders visible when IntersectionObserver is unavailable
 * - prefers-reduced-motion: globals.css forces instant visible state
 */

"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Extra delay in seconds (added on top of the fade-up). */
  delay?: number;
  /** Intersection threshold before revealing (0–1). */
  threshold?: number;
  /** Accessible label for the revealed region (optional). */
  as?: "div" | "section" | "li";
}

/**
 * Fade-up on first scroll into view.
 * @example
 * <Reveal delay={0.16}><ProductCard … /></Reveal>
 */
export function Reveal({ children, className, delay = 0, threshold = 0.15, as = "div" }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const safeThreshold = Number.isFinite(threshold) ? Math.min(Math.max(threshold, 0), 1) : 0.15;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: safeThreshold },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [threshold]);

  const Tag = as as "div";
  const style: CSSProperties | undefined =
    delay > 0 ? { animationDelay: `${delay}s` } : undefined;

  return (
    <Tag
      ref={ref}
      className={cn(visible ? "animate-fade-up" : "opacity-0", className)}
      style={style}
    >
      {children}
    </Tag>
  );
}

export default Reveal;
export type { RevealProps };
