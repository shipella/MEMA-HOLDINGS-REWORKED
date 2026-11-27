"use client";

import * as React from "react";
import { Loader2, RotateCcw, Smartphone, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { useCart } from "@/hooks/use-cart";
import { formatTZS } from "@/lib/data/products";
import { validateMpesaPhone, type PaymentMethod } from "@/lib/store/cart";

export type StkStatus = "idle" | "stk_sent" | "paid" | "pending" | "failed";

interface MpesaCheckoutProps {
  /** Override total shown on the CTA (defaults to cart totalTZS). */
  totalTZS?: number;
  /** Compact mode hides the Lipa mdogo mdogo hint. */
  compact?: boolean;
  /** Called with the created order number + WhatsApp link. */
  onSuccess?: (orderId: string, whatsappLink: string) => void;
  lang?: "en" | "sw";
}

const METHODS: { id: PaymentMethod; labelEn: string; labelSw: string }[] = [
  { id: "mpesa", labelEn: "M-Pesa", labelSw: "M-Pesa" },
  { id: "visa", labelEn: "Visa / Mastercard", labelSw: "Visa / Mastercard" },
  { id: "cod", labelEn: "Cash on Delivery", labelSw: "Malipo unapopokea" },
];

const t = {
  en: {
    phoneLabel: "M-Pesa phone",
    phonePh: "07XX XXX XXX",
    payWith: "Pay with",
    payNow: "Pay now",
    retry: "Retry STK push",
    whatsappFallback: "Finish on WhatsApp",
    stkSent: "STK push sent! Enter your M-Pesa PIN on your phone.",
    paid: "Payment confirmed — asante!",
    pending: "Waiting for M-Pesa confirmation…",
    failed: "STK push failed. Check the number and retry.",
    lipaHint:
      "Lipa mdogo mdogo available — split routers 2–12 months. Ask on WhatsApp after ordering.",
    empty: "Your cart is empty.",
  },
  sw: {
    phoneLabel: "Namba ya M-Pesa",
    phonePh: "07XX XXX XXX",
    payWith: "Lipa kwa",
    payNow: "Lipa sasa",
    retry: "Tuma tena STK",
    whatsappFallback: "Malizia WhatsApp",
    stkSent: "STK imetumwa! Weka PIN ya M-Pesa kwenye simu yako.",
    paid: "Malipo yamethibitishwa — asante!",
    pending: "Inasubiri thibitisho la M-Pesa…",
    failed: "STK imeshindikana. Angalia namba ujaribu tena.",
    lipaHint:
      "Lipa mdogo mdogo ipo — gawa malipo ya ruta miezi 2–12. Uliza WhatsApp baada ya kuagiza.",
    empty: "Kikapu chako kiko wazi.",
  },
} as const;

export default function MpesaCheckout({
  totalTZS,
  compact = false,
  onSuccess,
  lang = "en",
}: MpesaCheckoutProps) {
  const {
    items,
    totalTZS: cartTotal,
    promoCode,
    phone,
    phoneError,
    method,
    setPhone,
    setMethod,
  } = useCart();

  const [status, setStatus] = React.useState<StkStatus>("idle");
  const [busy, setBusy] = React.useState(false);
  const [lastOrderId, setLastOrderId] = React.useState<string | null>(null);
  const [whatsappLink, setWhatsappLink] = React.useState<string | null>(null);
  const [attempts, setAttempts] = React.useState(0);

  const copy = t[lang];
  const total = totalTZS ?? cartTotal;

  async function sendStkPush() {
    const check = validateMpesaPhone(phone);
    if (!check.valid) {
      setPhone(phone); // re-trigger store validation message
      toast.error(check.error ?? "Invalid phone number");
      return;
    }
    if (items.length === 0) {
      toast.error(copy.empty);
      return;
    }
    setBusy(true);
    setStatus("pending");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((l) => ({
            id: l.product.id,
            slug: l.product.slug,
            name: l.product.name.en,
            priceTZS: l.product.priceTZS,
            qty: l.qty,
            image: l.product.image,
          })),
          phone: check.normalized,
          method,
          promo: promoCode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error ?? "Order failed");
      }
      const orderStatus: string = data.status ?? "pending";
      setLastOrderId(data.orderId ?? null);
      setWhatsappLink(data.whatsappLink ?? null);
      if (orderStatus === "stk_sent") {
        setStatus("stk_sent");
        toast.success(copy.stkSent);
      } else if (orderStatus === "paid") {
        setStatus("paid");
        toast.success(copy.paid);
      } else {
        setStatus("pending");
      }
      setAttempts((n) => n + 1);
      if (data.orderId) onSuccess?.(data.orderId, data.whatsappLink ?? "");
    } catch (e) {
      console.error("mpesa checkout failed:", e);
      setStatus("failed");
      toast.error(e instanceof Error ? e.message : copy.failed);
      setAttempts((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      {/* Method selector — 48px targets */}
      <p className="mb-2 text-sm font-semibold text-foreground">{copy.payWith}</p>
      <div className="mb-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label={copy.payWith}>
        {METHODS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={method === m.id}
            onClick={() => setMethod(m.id)}
            className={`min-h-[48px] rounded-xl border px-2 text-xs font-semibold transition-all sm:text-sm ${
              method === m.id
                ? "border-accent bg-accent text-accent-foreground shadow-[0_8px_32px_-8px_rgb(230_0_0/0.35)]"
                : "border-border bg-background text-muted-foreground hover:border-accent/50"
            }`}
          >
            {lang === "sw" ? m.labelSw : m.labelEn}
          </button>
        ))}
      </div>

      {/* Phone input */}
      <label htmlFor="mpesa-phone" className="mb-1 block text-sm font-semibold text-foreground">
        {copy.phoneLabel} *
      </label>
      <div className="relative">
        <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          id="mpesa-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={copy.phonePh}
          aria-invalid={!!phoneError}
          aria-describedby={phoneError ? "mpesa-phone-error" : undefined}
          className={`min-h-[48px] w-full rounded-xl border bg-background py-3 pl-10 pr-3 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent ${
            phoneError ? "border-accent" : "border-border"
          }`}
        />
      </div>
      {phoneError && (
        <p id="mpesa-phone-error" role="alert" className="mt-1 text-xs font-medium text-accent">
          {phoneError}
        </p>
      )}

      {/* Status line */}
      {status !== "idle" && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-3 rounded-xl px-3 py-2 text-sm font-medium ${
            status === "paid"
              ? "bg-green-50 text-green-700"
              : status === "failed"
                ? "bg-red-50 text-accent"
                : "bg-secondary text-foreground"
          }`}
        >
          {status === "stk_sent" && copy.stkSent}
          {status === "paid" && copy.paid}
          {status === "pending" && (busy ? copy.pending : copy.stkSent)}
          {status === "failed" && copy.failed}
          {lastOrderId && (
            <span className="mt-1 block font-mono text-xs opacity-80">{lastOrderId}</span>
          )}
        </div>
      )}

      {/* CTA — 48px red */}
      <button
        type="button"
        onClick={sendStkPush}
        disabled={busy || items.length === 0}
        className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-base font-bold text-accent-foreground transition-all hover:opacity-90 disabled:opacity-50"
      >
        {busy ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" />
            {copy.pending}
          </>
        ) : (
          <>
            {copy.payNow} · {formatTZS(total)}
          </>
        )}
      </button>

      {/* Retry + WhatsApp fallback */}
      {(status === "failed" || (status !== "idle" && whatsappLink)) && (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={sendStkPush}
            disabled={busy}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-semibold text-foreground transition-all hover:border-accent/50 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            {copy.retry}
            {attempts > 0 && ` (${attempts})`}
          </button>
          {whatsappLink && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-bold text-white transition-all hover:opacity-90"
            >
              <MessageCircle className="h-4 w-4" />
              {copy.whatsappFallback}
            </a>
          )}
        </div>
      )}

      {!compact && (
        <p className="mt-3 rounded-xl bg-secondary/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
          {copy.lipaHint}
        </p>
      )}
    </div>
  );
}
