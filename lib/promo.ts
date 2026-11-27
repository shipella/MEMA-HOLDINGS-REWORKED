/**
 * MEMA promos — single source for checkout promo codes.
 * Re-exports canonical PROMOS from lib/data/products so
 * lib/store/cart.ts (applyPromo/calcTotals) stays in sync.
 *
 * Codes:
 *  - WELCOME10     → 10% off (first order)
 *  - FREEDELIVERY  → free Dar delivery (0% off goods, delivery fee waived)
 */

import { PROMOS as CANONICAL_PROMOS, type IPromo } from "@/lib/data/products";

export interface PromoDef extends IPromo {
  /** When true, Dar delivery fee is waived (no goods discount). */
  freeDelivery?: boolean;
}

export const FREEDELIVERY_PROMO: PromoDef = {
  code: "FREEDELIVERY",
  percentOff: 0,
  description: {
    en: "Free delivery in Dar es Salaam",
    sw: "Usafirishaji bure Dar es Salaam",
  },
  active: true,
  freeDelivery: true,
};

/** All valid promos — canonical WELCOME10 + FREEDELIVERY. */
export const VALID_PROMOS: PromoDef[] = [
  ...CANONICAL_PROMOS.map((p) => ({ ...p }) as PromoDef),
  // Avoid double-adding if canonical list ever gains FREEDELIVERY.
  ...(CANONICAL_PROMOS.some((p) => p.code.toUpperCase() === "FREEDELIVERY")
    ? []
    : [FREEDELIVERY_PROMO]),
];

export const VALID_PROMO_CODES = VALID_PROMOS.filter((p) => p.active).map(
  (p) => p.code.toUpperCase(),
);

/** Case-insensitive lookup; returns null for unknown/inactive codes. */
export function getPromo(code: string | null | undefined): PromoDef | null {
  const normalized = (code ?? "").trim().toUpperCase();
  if (!normalized) return null;
  return (
    VALID_PROMOS.find(
      (p) => p.code.toUpperCase() === normalized && p.active,
    ) ?? null
  );
}

/** True when the code is known and active. */
export function isValidPromo(code: string | null | undefined): boolean {
  return getPromo(code) !== null;
}

/** Discount in TZS for a subtotal (mirrors lib/store/cart applyPromo). */
export function promoDiscountTZS(
  code: string | null | undefined,
  subtotalTZS: number,
): number {
  const promo = getPromo(code);
  if (!promo || !Number.isFinite(subtotalTZS) || subtotalTZS <= 0) return 0;
  return Math.round((subtotalTZS * promo.percentOff) / 100);
}

export { CANONICAL_PROMOS as PROMOS };
export default VALID_PROMOS;
