/**
 * MEMA canonical constants — single source of truth for contact numbers.
 *
 * Real numbers:
 *  - SHOP_WHATSAPP (sales / shop): 255753221868
 *  - MEMA_PHONE (general): +255753221868
 *  - MEMA_PHONE_ALT: +255753221868
 *
 * Override with NEXT_PUBLIC_MEMA_WHATSAPP env. Falls back to the real shop
 * number (never a 255700000000 placeholder) so wa.me links always work.
 */

/** Real shop WhatsApp number (sales). */
export const SHOP_WHATSAPP = "255753221868";

/** General MEMA line. */
export const MEMA_PHONE = "+255753221868";

/** Alternate MEMA line. */
export const MEMA_PHONE_ALT = "+255753221868";

/** Support email. */
export const MEMA_SUPPORT_EMAIL = "info@mema.co.tz";

/**
 * Shop WhatsApp number: env override or real fallback.
 * Strips non-digits; guarantees a usable number even if env is empty/garbage.
 */
export function getShopWhatsApp(): string {
  try {
    const raw =
      typeof process !== "undefined"
        ? process.env.NEXT_PUBLIC_MEMA_WHATSAPP
        : undefined;
    const digits = (raw ?? "").replace(/\D/g, "");
    if (digits.length >= 9) return digits;
  } catch {
    // env unreadable — fall through to real number
  }
  return SHOP_WHATSAPP;
}

/** `tel:` href for the general MEMA line. */
export const MEMA_TEL_HREF = "tel:+255753221868";
