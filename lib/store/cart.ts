/**
 * MEMA cart store helpers — pure, testable, Prisma-ready.
 *
 * Single source of truth for cart persistence. The React binding lives in
 * `hooks/use-cart.ts`; everything here is framework-free so it can be reused
 * in API routes / server actions later.
 *
 * Storage:
 *  - canonical key: `mema_cart_v2` → { version, items, promoCode, updatedAt }
 *  - legacy keys auto-migrated on load: `mema_cart`, `cart`
 *
 * Prisma bridge (see prisma/schema.prisma):
 *  - CartItem { sessionId, packageId Int, quantity } — our catalogue ids are
 *    slugs (string), so `toPrismaCartPayload()` emits slug-based lines the
 *    future POST /api/cart route can resolve to Package Int ids.
 *  - Order { orderNumber, customerName/Email/Phone, totalAmount, status } —
 *    `toPrismaOrderPayload()` maps IOrder to that shape.
 */

import { PROMOS, type IProduct } from "@/lib/data/products";
import { getShopWhatsApp, MEMA_SUPPORT_EMAIL as SUPPORT_EMAIL } from "@/lib/constants";

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

export const CART_STORAGE_KEY = "mema_cart_v2";
export const LEGACY_CART_KEYS = ["mema_cart", "cart"] as const;
export const CART_STORAGE_VERSION = 2;

/** Shop WhatsApp — env override with real-number fallback (never placeholder). */
export const MEMA_WHATSAPP_NUMBER = getShopWhatsApp();

export const MEMA_SUPPORT_EMAIL = SUPPORT_EMAIL;

/* ------------------------------------------------------------------ */
/* Types (Architect contract)                                          */
/* ------------------------------------------------------------------ */

export interface CartLine {
  product: IProduct;
  qty: number;
}

export interface CartPersistedState {
  version: number;
  items: CartLine[];
  promoCode: string | null;
  updatedAt: string;
}

export type PaymentMethod = "mpesa" | "visa" | "cod";

export type OrderStatus =
  | "pending"
  | "stk_sent"
  | "paid"
  | "whatsapp";

export interface IOrder {
  id: string;
  orderNumber: string;
  items: CartLine[];
  phone: string;
  method: PaymentMethod;
  status: OrderStatus;
  subtotalTZS: number;
  discountTZS: number;
  totalTZS: number;
  promoCode: string | null;
  customerName?: string;
  createdAt: string;
}

export interface CartTotals {
  count: number;
  subtotalTZS: number;
  discountTZS: number;
  totalTZS: number;
}

export interface PhoneValidation {
  valid: boolean;
  /** Normalised `255XXXXXXXXX` form when valid. */
  normalized: string | null;
  error: string | null;
}

export interface PromoResult {
  promoCode: string | null;
  discountTZS: number;
  totalTZS: number;
  error: string | null;
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

const MAX_QTY_PER_LINE = 99;
const TANZANIA_MOBILE_RE = /^255[67]\d{8}$/;

/**
 * Normalise a Tanzanian mobile number to `255XXXXXXXXX`.
 * Accepts `07…`, `7…`, `255…`, `+255…` with spaces/dashes.
 */
export function normalizeTzPhone(input: string): string {
  const digits = (input ?? "").replace(/\D/g, "");
  if (digits.startsWith("255") && digits.length === 12) return digits;
  if (digits.startsWith("0") && digits.length === 10) {
    return `255${digits.slice(1)}`;
  }
  if (digits.length === 9 && /^[67]/.test(digits)) return `255${digits}`;
  // Return digits as-is so the validator can report a useful error.
  return digits;
}

/**
 * Validate an M-Pesa phone number. M-Pesa requires a Tanzanian
 * Vodacom-capable MSISDN: `255` + 9 digits (6/7 prefix).
 */
export function validateMpesaPhone(input: string): PhoneValidation {
  if (!input || !input.trim()) {
    return { valid: false, normalized: null, error: "Phone number is required" };
  }
  const normalized = normalizeTzPhone(input.trim());
  if (!TANZANIA_MOBILE_RE.test(normalized)) {
    return {
      valid: false,
      normalized: null,
      error: "Enter a valid Tanzanian number, e.g. 0754 000 000",
    };
  }
  return { valid: true, normalized, error: null };
}

export function isValidQty(qty: unknown): qty is number {
  return (
    typeof qty === "number" &&
    Number.isInteger(qty) &&
    qty >= 1 &&
    qty <= MAX_QTY_PER_LINE
  );
}

function isCartLineLike(value: unknown): value is CartLine {
  if (typeof value !== "object" || value === null) return false;
  const line = value as { product?: unknown; qty?: unknown };
  if (typeof line.product !== "object" || line.product === null) return false;
  const product = line.product as { id?: unknown; priceTZS?: unknown };
  return (
    typeof product.id === "string" &&
    typeof product.priceTZS === "number" &&
    Number.isFinite(product.priceTZS) &&
    isValidQty(line.qty)
  );
}

/**
 * Coerce a legacy cart entry into a canonical CartLine.
 * Accepts the old `app/packages/page.tsx` shape
 * (`{ id: number, name, price, quantity }`) plus the tolerant
 * `{ id, name, priceTZS|price, qty|quantity, slug?, image? }` form.
 * Returns null when the entry is unusable instead of throwing,
 * so corrupt storage never breaks the shop.
 */
export function normalizeLegacyLine(raw: unknown): CartLine | null {
  if (isCartLineLike(raw)) return raw;
  if (typeof raw !== "object" || raw === null) return null;
  const entry = raw as Record<string, unknown>;
  const id =
    typeof entry.id === "string"
      ? entry.id
      : typeof entry.id === "number" && Number.isFinite(entry.id)
        ? String(entry.id)
        : null;
  const name = typeof entry.name === "string" ? entry.name.trim() : "";
  const priceTZS =
    typeof entry.priceTZS === "number"
      ? entry.priceTZS
      : typeof entry.price === "number"
        ? entry.price
        : null;
  if (!id || !name || priceTZS === null || !Number.isFinite(priceTZS) || priceTZS < 0) {
    return null;
  }
  const qtyRaw =
    typeof entry.qty === "number"
      ? entry.qty
      : typeof entry.quantity === "number"
        ? entry.quantity
        : 1;
  const qty = Math.min(
    MAX_QTY_PER_LINE,
    Math.max(1, Math.floor(qtyRaw) || 1),
  );
  const slug = typeof entry.slug === "string" ? entry.slug : id;
  const image = typeof entry.image === "string" ? entry.image : "";
  // Passthrough known catalogue categories (legacy `kind` maps the same way);
  // default to "fwa" so corrupt/unknown values never break the cart.
  const rawKind =
    typeof entry.category === "string"
      ? entry.category
      : typeof entry.kind === "string"
        ? entry.kind
        : "fwa";
  const category =
    rawKind === "m2m" ||
    rawKind === "fwa" ||
    rawKind === "fibre" ||
    rawKind === "sme" ||
    rawKind === "agri" ||
    rawKind === "lipa"
      ? rawKind
      : "fwa";
  return {
    product: {
      id,
      slug,
      category,
      name: { en: name, sw: name },
      priceTZS: Math.round(priceTZS),
      image,
      specs: [],
    },
    qty,
  };
}

/** Filter + coerce any raw array into valid canonical lines (deduped by id). */
export function sanitizeLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];
  const lines: CartLine[] = [];
  for (const entry of raw) {
    const line = normalizeLegacyLine(entry);
    if (!line) continue;
    const existing = lines.find((l) => l.product.id === line.product.id);
    if (existing) {
      existing.qty = Math.min(MAX_QTY_PER_LINE, existing.qty + line.qty);
    } else {
      lines.push(line);
    }
  }
  return lines;
}

/* ------------------------------------------------------------------ */
/* Totals + promo                                                      */
/* ------------------------------------------------------------------ */

/** Sum of `priceTZS × qty` across lines (tolerates legacy shapes). */
export function calcSubtotal(items: CartLine[]): number {
  if (!Array.isArray(items)) {
    throw new Error("calcSubtotal expects an array of cart lines");
  }
  return sanitizeLines(items).reduce(
    (sum, line) => sum + line.product.priceTZS * line.qty,
    0,
  );
}

/**
 * Apply a promo code to a subtotal. Lookup is case-insensitive against
 * active entries in PROMOS (e.g. WELCOME10 → 10% off).
 */
export function applyPromo(
  rawCode: string | null | undefined,
  subtotalTZS: number,
): PromoResult {
  if (!Number.isFinite(subtotalTZS) || subtotalTZS < 0) {
    throw new Error("applyPromo expects a non-negative finite subtotal");
  }
  const code = (rawCode ?? "").trim().toUpperCase();
  if (!code) {
    return { promoCode: null, discountTZS: 0, totalTZS: subtotalTZS, error: null };
  }
  const promo = PROMOS.find((p) => p.code.toUpperCase() === code && p.active);
  if (!promo) {
    return {
      promoCode: null,
      discountTZS: 0,
      totalTZS: subtotalTZS,
      error: `Code ${code} is not valid`,
    };
  }
  const discountTZS = Math.round((subtotalTZS * promo.percentOff) / 100);
  return {
    promoCode: promo.code,
    discountTZS,
    totalTZS: Math.max(0, subtotalTZS - discountTZS),
    error: null,
  };
}

/** Full cart totals: count + subtotal + promo discount + total. */
export function calcTotals(
  items: CartLine[],
  promoCode: string | null = null,
): CartTotals {
  const safeItems = sanitizeLines(items);
  const count = safeItems.reduce((sum, line) => sum + line.qty, 0);
  const subtotalTZS = safeItems.reduce(
    (sum, line) => sum + line.product.priceTZS * line.qty,
    0,
  );
  const { discountTZS, totalTZS } = applyPromo(promoCode, subtotalTZS);
  return { count, subtotalTZS, discountTZS, totalTZS };
}

/* ------------------------------------------------------------------ */
/* Order id + WhatsApp                                                 */
/* ------------------------------------------------------------------ */

function randomSuffix(length = 4): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  for (const byte of bytes) out += alphabet[byte % alphabet.length];
  return out;
}

/** Human-trackable order number, e.g. `MEMA-20260930-7KQ2`. */
export function generateOrderNumber(now: Date = new Date()): string {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new Error("generateOrderNumber expects a valid Date");
  }
  const stamp = now.toISOString().slice(0, 10).replace(/-/g, "");
  return `MEMA-${stamp}-${randomSuffix(4)}`;
}

/** Collision-safe client order id (also usable as Prisma idempotency key). */
export function generateOrderId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `order-${Date.now()}-${randomSuffix(6)}`;
}

export interface WhatsAppBuildOptions {
  shopNumber?: string;
  customerName?: string;
  orderNumber?: string;
  locale?: "en" | "sw";
  enquiryOnly?: boolean;
}

function cartLineLabel(line: CartLine, locale: "en" | "sw"): string {
  const name =
    locale === "sw" ? line.product.name.sw : line.product.name.en;
  const lineTotal = (line.product.priceTZS * line.qty).toLocaleString("en-US");
  const period = line.product.billingPeriod === "month" ? (locale === "sw" ? " (mwezi wa kwanza)" : " (first month)") : "";
  return `• ${name}${period} ×${line.qty} — TSh ${lineTotal}`;
}

/**
 * Build a `wa.me` deep link carrying the order summary. Message stays under
 * WhatsApp's text limits for realistic carts; caller opens it via
 * `window.open(link, "_blank")`.
 */
export function buildWhatsAppLink(
  items: CartLine[],
  totals: CartTotals,
  phone: string,
  method: PaymentMethod,
  options: WhatsAppBuildOptions = {},
): string {
  const safeItems = sanitizeLines(items);
  if (safeItems.length === 0) {
    throw new Error("buildWhatsAppLink needs at least one cart line");
  }
  const shop = (options.shopNumber ?? MEMA_WHATSAPP_NUMBER).replace(/\D/g, "");
  if (!shop) throw new Error("buildWhatsAppLink needs a shop WhatsApp number");

  const locale = options.locale ?? "en";
  const header =
    locale === "sw" ? "Habari MEMA! Naomba oda:" : "Hello MEMA! I would like to order:";
  const lines = safeItems.map((line) => cartLineLabel(line, locale));
  const promoLine =
    totals.discountTZS > 0
      ? `\nDiscount: -TSh ${totals.discountTZS.toLocaleString("en-US")}`
      : "";
  const message = [
    header,
    "",
    ...lines,
    "",
    `Subtotal: TSh ${totals.subtotalTZS.toLocaleString("en-US")}${promoLine}`,
    `Total: TSh ${totals.totalTZS.toLocaleString("en-US")}`,
    options.enquiryOnly ? `Payment: not collected; arrangements to be confirmed. Contact: ${phone}` : `Payment: ${method.toUpperCase()} (${phone})`,
    options.orderNumber ? `Order: ${options.orderNumber}` : "",
    options.customerName ? `Name: ${options.customerName}` : "",
  ]
    .filter((line) => line !== "")
    .join("\n");

  return `https://wa.me/${shop}?text=${encodeURIComponent(message)}`;
}

/* ------------------------------------------------------------------ */
/* Persistence (canonical key + legacy migration)                      */
/* ------------------------------------------------------------------ */

function readKey(key: string): CartLine[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    // Canonical shape { items: [...] } or legacy bare array [...]
    const candidate = Array.isArray(parsed)
      ? parsed
      : (parsed as { items?: unknown }).items;
    if (!Array.isArray(candidate)) return null;
    const lines = sanitizeLines(candidate);
    return lines.length > 0 || candidate.length === 0 ? lines : null;
  } catch {
    return null;
  }
}

/**
 * Load persisted cart, migrating `mema_cart` / `cart` → `mema_cart_v2`.
 * Safe to call on the server (returns empty state outside the browser).
 */
export function loadPersistedCart(): CartPersistedState {
  const empty: CartPersistedState = {
    version: CART_STORAGE_VERSION,
    items: [],
    promoCode: null,
    updatedAt: new Date(0).toISOString(),
  };
  if (typeof window === "undefined") return empty;
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CartPersistedState>;
      const items = sanitizeLines(parsed.items);
      return {
        version: CART_STORAGE_VERSION,
        items,
        promoCode:
          typeof parsed.promoCode === "string" ? parsed.promoCode : null,
        updatedAt:
          typeof parsed.updatedAt === "string"
            ? parsed.updatedAt
            : new Date().toISOString(),
      };
    }
    // Migrate first legacy key that holds valid lines.
    for (const legacyKey of LEGACY_CART_KEYS) {
      const lines = readKey(legacyKey);
      if (lines) {
        const migrated: CartPersistedState = {
          version: CART_STORAGE_VERSION,
          items: lines,
          promoCode: null,
          updatedAt: new Date().toISOString(),
        };
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(migrated));
        for (const key of LEGACY_CART_KEYS) localStorage.removeItem(key);
        return migrated;
      }
    }
    return { ...empty, updatedAt: new Date().toISOString() };
  } catch {
    return { ...empty, updatedAt: new Date().toISOString() };
  }
}

/** Persist cart state under the canonical key. No-op on the server. */
export function savePersistedCart(
  items: CartLine[],
  promoCode: string | null,
): void {
  if (typeof window === "undefined") return;
  const state: CartPersistedState = {
    version: CART_STORAGE_VERSION,
    items: sanitizeLines(items),
    promoCode,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full / blocked (private mode) — cart still works in memory.
  }
}

/** Clear canonical + legacy keys (used after successful checkout). */
export function clearPersistedCart(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
    for (const key of LEGACY_CART_KEYS) localStorage.removeItem(key);
  } catch {
    // Ignore — in-memory state is already cleared by the caller.
  }
}

/* ------------------------------------------------------------------ */
/* Prisma-ready serializers                                            */
/* ------------------------------------------------------------------ */

/**
 * Shape for a future POST /api/cart: slug lines the server resolves to
 * Package Int ids (prisma CartItem needs packageId: Int + sessionId).
 */
export function toPrismaCartPayload(
  sessionId: string,
  items: CartLine[],
): { sessionId: string; lines: { packageSlug: string; quantity: number; unitPriceTZS: number }[] } {
  if (!sessionId || !sessionId.trim()) {
    throw new Error("toPrismaCartPayload needs a sessionId");
  }
  return {
    sessionId: sessionId.trim(),
    lines: sanitizeLines(items).map((line) => ({
      packageSlug: line.product.slug,
      quantity: line.qty,
      unitPriceTZS: line.product.priceTZS,
    })),
  };
}

/**
 * Map a client IOrder to prisma Order columns. `status` maps client
 * `whatsapp` → PENDING (CRM triage), `stk_sent` → PROCESSING so the
 * existing OrderStatus enum needs no migration yet.
 */
export function toPrismaOrderPayload(order: IOrder): {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalAmount: number;
  status: "PENDING" | "PROCESSING" | "CONFIRMED";
  notes: string;
} {
  const status =
    order.status === "stk_sent"
      ? "PROCESSING"
      : order.status === "paid"
        ? "CONFIRMED"
        : "PENDING";
  return {
    orderNumber: order.orderNumber,
    customerName: order.customerName ?? "WhatsApp customer",
    customerEmail: "",
    customerPhone: order.phone,
    totalAmount: order.totalTZS,
    status,
    notes: `method=${order.method} promo=${order.promoCode ?? "none"} source=whatsapp-checkout`,
  };
}
