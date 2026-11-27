'use client';

/**
 * MEMA use-cart — single source of truth for the shop cart.
 *
 * React Context + localStorage (zustand is NOT installed — see package.json).
 * Replaces the scattered `mema_cart` useState in `app/packages/page.tsx`.
 *
 * Canonical line shape (Architect): `{ product: IProduct, qty }`.
 * Legacy entries (`{ id: number, name, price, quantity }` from the old
 * packages page, or `{ id, name, priceTZS, qty }`) are auto-normalised on
 * load AND on add, so one cart key works across the whole site.
 *
 * Usage:
 * ```tsx
 * // app/layout.tsx
 * import { CartProvider } from "@/hooks/use-cart";
 * <CartProvider>…</CartProvider>
 *
 * // any client component
 * const { items, totalTZS, add, checkoutViaWhatsApp } = useCart();
 * ```
 */

import * as React from "react";
import { toast } from "sonner";

import type { IProduct } from "@/lib/data/products";
import {
  applyPromo,
  buildWhatsAppLink,
  calcTotals,
  clearPersistedCart,
  generateOrderId,
  generateOrderNumber,
  loadPersistedCart,
  normalizeLegacyLine,
  savePersistedCart,
  validateMpesaPhone,
  type CartLine,
  type IOrder,
  type OrderStatus,
  type PaymentMethod,
} from "@/lib/store/cart";

/* ------------------------------------------------------------------ */
/* Public store shape (Architect: ICartStore + IOrder)                  */
/* ------------------------------------------------------------------ */

/** Tolerant add-input: full IProduct or legacy `{ id, name, priceTZS }` card. */
export type AddableProduct =
  | IProduct
  | {
      id: string | number;
      slug?: string;
      name: string | { en: string; sw: string };
      priceTZS?: number;
      price?: number;
      image?: string;
    };

/** Legacy card shape used by commerce components (kept working). */
export interface CartLineInput {
  id: string;
  slug?: string;
  kind?: "product" | "package" | "fibre";
  name: string;
  priceTZS: number;
  image?: string;
}

export interface ICartStore {
  items: CartLine[];
  count: number;
  subtotalTZS: number;
  discountTZS: number;
  totalTZS: number;
  promoCode: string | null;
  promoError: string | null;
  phone: string;
  phoneError: string | null;
  method: PaymentMethod;
  lastOrder: IOrder | null;
  hydrated: boolean;
  add: (product: AddableProduct, qty?: number) => void;
  /** Legacy alias of `add` (same behaviour, card-style input). */
  addItem: (input: AddableProduct | CartLineInput, qty?: number) => void;
  remove: (productId: string) => void;
  /** Legacy alias of `remove`. */
  removeItem: (id: string) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
  isInCart: (id: string) => boolean;
  applyPromoCode: (code: string) => boolean;
  clearPromo: () => void;
  setPhone: (phone: string) => void;
  setMethod: (method: PaymentMethod) => void;
  /** Creates an IOrder (status `whatsapp`) + wa.me link. Does not open it. */
  checkoutViaWhatsApp: (options?: {
    customerName?: string;
    shopNumber?: string;
  }) => { order: IOrder; link: string };
}

const CartContext = React.createContext<ICartStore | null>(null);

const METHODS: PaymentMethod[] = ["mpesa", "visa", "cod"];
const MAX_QTY = 99;

function isProductLike(value: unknown): value is IProduct {
  if (typeof value !== "object" || value === null) return false;
  const p = value as { id?: unknown; priceTZS?: unknown; slug?: unknown };
  return (
    typeof p.id === "string" &&
    typeof p.slug === "string" &&
    typeof p.priceTZS === "number" &&
    Number.isFinite(p.priceTZS) &&
    p.priceTZS >= 0
  );
}

/** Resolve any add-input to a canonical IProduct (throws on invalid). */
function toProduct(input: AddableProduct | CartLineInput): IProduct {
  if (isProductLike(input)) return input;
  const coerced = normalizeLegacyLine({
    id: (input as { id?: unknown }).id,
    slug: (input as { slug?: unknown }).slug,
    name:
      typeof (input as { name?: unknown }).name === "string"
        ? (input as { name: string }).name
        : ((input as { name?: { en?: string } }).name?.en ?? ""),
    priceTZS:
      (input as { priceTZS?: unknown }).priceTZS ??
      (input as { price?: unknown }).price,
    qty: 1,
    image: (input as { image?: unknown }).image,
  });
  if (!coerced) {
    throw new Error(
      "[use-cart] add requires a valid IProduct or { id, name, priceTZS }",
    );
  }
  return coerced.product;
}

function notifyAdded(name: string): void {
  try {
    toast.success(`${name} added to cart`, {
      description: "Review your cart and proceed to checkout",
    });
  } catch {
    // Toast must never break add-to-cart.
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<CartLine[]>([]);
  const [promoCode, setPromoCode] = React.useState<string | null>(null);
  const [promoError, setPromoError] = React.useState<string | null>(null);
  const [phone, setPhoneState] = React.useState("");
  const [phoneError, setPhoneError] = React.useState<string | null>(null);
  const [method, setMethodState] = React.useState<PaymentMethod>("mpesa");
  const [lastOrder, setLastOrder] = React.useState<IOrder | null>(null);
  const [hydrated, setHydrated] = React.useState(false);

  // Hydrate once from localStorage (incl. legacy mema_cart/cart migration).
  React.useEffect(() => {
    const persisted = loadPersistedCart();
    setItems(persisted.items);
    setPromoCode(persisted.promoCode);
    setHydrated(true);
  }, []);

  // Persist on every change (skip first render before hydration so we
  // never clobber stored lines with the initial empty state).
  React.useEffect(() => {
    if (!hydrated) return;
    savePersistedCart(items, promoCode);
  }, [items, promoCode, hydrated]);

  const totals = React.useMemo(
    () => calcTotals(items, promoCode),
    [items, promoCode],
  );

  const add = React.useCallback((input: AddableProduct, qty = 1) => {
    const product = toProduct(input);
    const safeQty = Number.isInteger(qty) && qty > 0 ? Math.min(qty, MAX_QTY) : 1;
    setItems((prev) => {
      const existing = prev.find((line) => line.product.id === product.id);
      if (existing) {
        return prev.map((line) =>
          line.product.id === product.id
            ? { ...line, qty: Math.min(MAX_QTY, line.qty + safeQty) }
            : line,
        );
      }
      return [...prev, { product, qty: safeQty }];
    });
    notifyAdded(product.name.en);
  }, []);

  const addItem = React.useCallback(
    (input: AddableProduct | CartLineInput, qty = 1) => {
      add(input as AddableProduct, qty);
    },
    [add],
  );

  const remove = React.useCallback((productId: string) => {
    if (!productId) return;
    setItems((prev) => prev.filter((line) => line.product.id !== productId));
  }, []);

  const removeItem = React.useCallback(
    (id: string) => {
      remove(id);
    },
    [remove],
  );

  const setQty = React.useCallback((productId: string, qty: number) => {
    if (!productId) return;
    setItems((prev) => {
      if (!Number.isInteger(qty) || qty <= 0) {
        return prev.filter((line) => line.product.id !== productId);
      }
      return prev.map((line) =>
        line.product.id === productId
          ? { ...line, qty: Math.min(MAX_QTY, qty) }
          : line,
      );
    });
  }, []);

  const clear = React.useCallback(() => {
    setItems([]);
    setPromoCode(null);
    setPromoError(null);
    clearPersistedCart();
  }, []);

  const isInCart = React.useCallback(
    (id: string) => items.some((line) => line.product.id === id),
    [items],
  );

  const applyPromoCode = React.useCallback(
    (code: string) => {
      const result = applyPromo(code, calcTotals(items).subtotalTZS);
      if (result.error || !result.promoCode) {
        setPromoError(result.error ?? "Invalid promo code");
        return false;
      }
      setPromoCode(result.promoCode);
      setPromoError(null);
      return true;
    },
    [items],
  );

  const clearPromo = React.useCallback(() => {
    setPromoCode(null);
    setPromoError(null);
  }, []);

  const setPhone = React.useCallback((value: string) => {
    setPhoneState(value);
    // Live-validate only once the user typed something.
    if (!value) {
      setPhoneError(null);
      return;
    }
    setPhoneError(validateMpesaPhone(value).error);
  }, []);

  const setMethod = React.useCallback((next: PaymentMethod) => {
    if (!METHODS.includes(next)) {
      throw new Error(`setMethod expects one of ${METHODS.join(", ")}`);
    }
    setMethodState(next);
  }, []);

  const checkoutViaWhatsApp = React.useCallback(
    (options: { customerName?: string; shopNumber?: string } = {}) => {
      if (items.length === 0) {
        throw new Error("Cannot checkout with an empty cart");
      }
      const check = validateMpesaPhone(phone);
      if (!check.valid || !check.normalized) {
        setPhoneError(check.error);
        throw new Error(check.error ?? "Invalid M-Pesa phone number");
      }
      const orderTotals = calcTotals(items, promoCode);
      const orderNumber = generateOrderNumber(new Date());
      const status: OrderStatus = "whatsapp";
      const order: IOrder = {
        id: generateOrderId(),
        orderNumber,
        items,
        phone: check.normalized,
        method,
        status,
        subtotalTZS: orderTotals.subtotalTZS,
        discountTZS: orderTotals.discountTZS,
        totalTZS: orderTotals.totalTZS,
        promoCode,
        customerName: options.customerName?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      const link = buildWhatsAppLink(items, orderTotals, check.normalized, method, {
        shopNumber: options.shopNumber,
        customerName: order.customerName,
        orderNumber,
      });
      setLastOrder(order);
      return { order, link };
    },
    [items, phone, method, promoCode],
  );

  const value = React.useMemo<ICartStore>(
    () => ({
      items,
      count: totals.count,
      subtotalTZS: totals.subtotalTZS,
      discountTZS: totals.discountTZS,
      totalTZS: totals.totalTZS,
      promoCode,
      promoError,
      phone,
      phoneError,
      method,
      lastOrder,
      hydrated,
      add,
      addItem,
      remove,
      removeItem,
      setQty,
      clear,
      isInCart,
      applyPromoCode,
      clearPromo,
      setPhone,
      setMethod,
      checkoutViaWhatsApp,
    }),
    [
      items,
      totals,
      promoCode,
      promoError,
      phone,
      phoneError,
      method,
      lastOrder,
      hydrated,
      add,
      addItem,
      remove,
      removeItem,
      setQty,
      clear,
      isInCart,
      applyPromoCode,
      clearPromo,
      setPhone,
      setMethod,
      checkoutViaWhatsApp,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/**
 * Access the cart store. Must be used inside `<CartProvider>`.
 * @throws Error when used outside the provider (fail fast, not silent null).
 */
export function useCart(): ICartStore {
  const store = React.useContext(CartContext);
  if (!store) {
    throw new Error("useCart must be used within <CartProvider>");
  }
  return store;
}

export type { CartLine, IOrder, OrderStatus, PaymentMethod };
