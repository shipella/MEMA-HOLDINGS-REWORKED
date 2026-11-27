/**
 * Animations barrel (T11) — shared motion kit.
 *
 * - Stagger / StaggerItem — 0.08s cinematic cadence
 * - Reveal — IntersectionObserver scroll-in (once)
 * - Counter — rAF roll-up stats (About: 350 / 6+ / 11+ / 24/7)
 * - Marquee — trust strip loop
 *
 * Drop-in, zero new deps (CSS + rAF only — framer-motion intentionally
 * NOT required). See `app/page.tsx` About section for swap-in example:
 * replace the local `Counter` with `import { Counter } from
 * "@/components/animations"` — identical props.
 */

export { Stagger, StaggerItem, default as StaggerDefault } from "./stagger";
export type { StaggerProps, StaggerItemProps } from "./stagger";
export { Reveal, default as RevealDefault } from "./reveal";
export type { RevealProps } from "./reveal";
export { Counter, default as CounterDefault } from "./counter";
export type { CounterProps } from "./counter";
export { Marquee, default as MarqueeDefault } from "./marquee";
export type { MarqueeProps } from "./marquee";
