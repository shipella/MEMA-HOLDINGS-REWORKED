/**
 * Marquee — trust strip (T11).
 *
 * meng-to `marquee-loop`:
 * - seamless loop: items duplicated 2×, `translateX(-50%)` keyframes
 *   (`.animate-marquee` in globals.css, 30s linear infinite)
 * - pauses on hover/focus for readability
 * - `prefers-reduced-motion`: animation disabled globally, static row
 * - 48px-safe: strip itself is non-interactive (aria-hidden duplicate)
 */

import { cn } from "@/lib/utils";

interface MarqueeProps {
  /** Trust items. Defaults to the bilingual Vodacom strip. */
  items?: string[];
  className?: string;
  /** Accessible label for the strip region. */
  ariaLabel?: string;
}

const DEFAULT_ITEMS = [
  "Official Vodacom Partner",
  "350 Mbps 5G",
  "Free delivery in Dar",
  "M-Pesa Till in 24h",
  "Free fibre router",
  "EAGC partner farms",
  "24/7 support",
];

/**
 * Infinite trust marquee.
 * @example
 * <Marquee items={["Fast delivery", "Secure", "7-day returns", "Vodacom partner"]} />
 */
export function Marquee({ items, className, ariaLabel = "Our promises" }: MarqueeProps) {
  const list = items && items.length > 0 ? items : DEFAULT_ITEMS;
  const loop = [...list, ...list];

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className={cn(
        "marquee-pause overflow-hidden border-t border-white/10 bg-black/35 py-3 backdrop-blur-md",
        className,
      )}
    >
      <div className="animate-marquee flex w-max items-center gap-8 pr-8">
        {loop.map((item, i) => (
          <span
            key={`${item}-${i}`}
            aria-hidden={i >= list.length}
            className="flex items-center gap-8 whitespace-nowrap text-xs font-bold uppercase tracking-[0.2em] text-white/60"
          >
            {item}
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#E60000]" />
          </span>
        ))}
      </div>
      <style>{`.marquee-pause:hover .animate-marquee,.marquee-pause:focus-within .animate-marquee{animation-play-state:paused}`}</style>
    </div>
  );
}

export default Marquee;
export type { MarqueeProps };
