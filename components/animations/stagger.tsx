/**
 * Stagger — cinematic entrance cadence (T11).
 *
 * meng-to `animation-systems` + `staggered-word-reveal`:
 * - 0.08s step (matches `lib/tokens.ts` motion.stagger + globals `.stagger-N`)
 * - ease cubic-bezier(0.22,1,0.36,1) via `.animate-fade-up`
 * - prefers-reduced-motion handled globally in globals.css
 *
 * Build-safe: CSS only, no framer-motion.
 */

import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { motion } from "@/lib/tokens";

const STAGGER_S = motion.stagger; // 0.08

interface StaggerProps {
  children: ReactNode;
  className?: string;
  /** Base delay in seconds before the first item. */
  delay?: number;
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
  /** Zero-based index — drives `index * 0.08s` delay. */
  index?: number;
}

/**
 * Container — just a layout wrapper. Pair with `StaggerItem`.
 * @example
 * <Stagger className="grid gap-6 md:grid-cols-3">
 *   {items.map((c, i) => <StaggerItem key={c.id} index={i}>{c.node}</StaggerItem>)}
 * </Stagger>
 */
export function Stagger({ children, className, delay = 0 }: StaggerProps) {
  const style: CSSProperties | undefined =
    delay > 0 ? { animationDelay: `${delay}s` } : undefined;
  return (
    <div className={cn(className)} style={style}>
      {children}
    </div>
  );
}

/**
 * Item — fade-up entrance with `index * 0.08s` delay.
 * Uses `.stagger-1..6` for the first six, inline style beyond that.
 */
export function StaggerItem({ children, className, index = 0 }: StaggerItemProps) {
  const safe = Number.isFinite(index) && index > 0 ? Math.floor(index) : 0;
  const useClass = safe >= 1 && safe <= 6 ? `stagger-${safe}` : undefined;
  const style: CSSProperties | undefined = useClass
    ? undefined
    : safe > 0
      ? { animationDelay: `${Math.round(safe * STAGGER_S * 1000) / 1000}s` }
      : undefined;
  return (
    <div className={cn("animate-fade-up", useClass, className)} style={style}>
      {children}
    </div>
  );
}

export default Stagger;
export type { StaggerProps, StaggerItemProps };
