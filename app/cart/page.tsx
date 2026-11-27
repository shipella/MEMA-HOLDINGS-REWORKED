"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Minus,
  Plus,
  Trash2,
  ShoppingCart,
  Tag,
  PackageSearch,
  ShieldCheck,
  Truck,
  RotateCcw,
  MessageCircle,
  Phone,
} from "lucide-react";
import { toast } from "sonner";

import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import MpesaCheckout from "@/components/checkout/mpesa-checkout";
import { useCart } from "@/hooks/use-cart";
import { formatTZS } from "@/lib/data/products";
import { isValidPromo } from "@/lib/promo";

const STRINGS = {
  en: {
    back: "Back to shopping",
    title: "Your Cart",
    subtitle: "Review items, apply WELCOME10, then pay with M-Pesa.",
    empty: "Your cart is empty",
    emptyHint: "Add a router or bundle — WELCOME10 gives 10% off your first order.",
    browse: "Browse packages",
    promoLabel: "Promo code",
    promoPh: "WELCOME10",
    apply: "Apply",
    removePromo: "Remove",
    promoOk: "Promo applied",
    promoBad: "Code is not valid — try WELCOME10",
    subtotal: "Subtotal",
    discount: "Discount",
    delivery: "Delivery",
    deliveryFree: "FREE (Dar)",
    deliveryCalc: "Calculated on WhatsApp",
    total: "Total",
    checkoutTitle: "Checkout — TZS only",
    trackTitle: "Track your order",
    trackPh: "MEMA-20250101-XXXX",
    trackBtn: "Track",
    trackOk: "Order found in this browser",
    trackMiss:
      "Order number looks valid. If you ordered on another device, ask MEMA on WhatsApp.",
    trustFast: "Fast delivery",
    trustFastSw: "Dar + upcountry",
    trustSecure: "Secure M-Pesa",
    trustSecureSw: "STK push + PIN",
    trustReturns: "7-day returns",
    trustReturnsSw: "Faulty routers",
    payRow: "We accept",
    help: "Need help?",
    helpCta: "WhatsApp +255 763 444 442",
    shopLine: "Or call MEMA:",
    orderPlaced: "Order placed",
  },
  sw: {
    back: "Rudi kununua",
    title: "Kikapu chako",
    subtitle: "Kagua bidhaa, tumia WELCOME10, kisha lipa na M-Pesa.",
    empty: "Kikapu chako kiko wazi",
    emptyHint: "Ongeza ruta au kifurushi — WELCOME10 inatoa 10% punguzo.",
    browse: "Angalia vifurushi",
    promoLabel: "Msimbo wa punguzo",
    promoPh: "WELCOME10",
    apply: "Tumia",
    removePromo: "Ondoa",
    promoOk: "Punguzo limetumika",
    promoBad: "Msimbo si sahihi — jaribu WELCOME10",
    subtotal: "Jumla ndogo",
    discount: "Punguzo",
    delivery: "Usafirishaji",
    deliveryFree: "BURE (Dar)",
    deliveryCalc: "Itathibitishwa WhatsApp",
    total: "Jumla",
    checkoutTitle: "Malipo — TSh pekee",
    trackTitle: "Fuatilia oda yako",
    trackPh: "MEMA-20250101-XXXX",
    trackBtn: "Fuatilia",
    trackOk: "Oda imepatikana kwenye kivinjari hiki",
    trackMiss: "Namba inaonekana sahihi. Kama uliagiza kifaa kingine, uliza MEMA WhatsApp.",
    trustFast: "Usafirishaji haraka",
    trustFastSw: "Dar + mikoani",
    trustSecure: "M-Pesa salama",
    trustSecureSw: "STK + PIN",
    trustReturns: "Kurudisha siku 7",
    trustReturnsSw: "Ruta zenye hitilafu",
    payRow: "Tunapokea",
    help: "Unahitaji msaada?",
    helpCta: "WhatsApp +255 763 444 442",
    shopLine: "Au piga MEMA:",
    orderPlaced: "Oda imetumwa",
  },
} as const;

export default function CartPage() {
  const router = useRouter();
  const [lang, setLang] = React.useState<"en" | "sw">("en");
  const {
    items,
    count,
    subtotalTZS,
    discountTZS,
    totalTZS,
    promoCode,
    promoError,
    applyPromoCode,
    clearPromo,
    setQty,
    remove,
    clear,
    lastOrder,
    hydrated,
  } = useCart();

  const [promoInput, setPromoInput] = React.useState("");
  const [trackInput, setTrackInput] = React.useState("");
  const [trackMsg, setTrackMsg] = React.useState<string | null>(null);

  const s = STRINGS[lang];
  const freeDelivery = promoCode?.toUpperCase() === "FREEDELIVERY";

  // Keep promo input in sync once hydrated from mema_cart_v2.
  React.useEffect(() => {
    if (hydrated && promoCode) setPromoInput(promoCode);
  }, [hydrated, promoCode]);

  function handleApplyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (!isValidPromo(code)) {
      toast.error(s.promoBad);
      return;
    }
    const ok = applyPromoCode(code);
    if (ok) toast.success(`${s.promoOk}: ${code}`);
    else toast.error(promoError ?? s.promoBad);
  }

  function handleTrack() {
    const v = trackInput.trim().toUpperCase();
    if (!/^MEMA-\d{8}-[A-Z0-9]{4}$/.test(v)) {
      setTrackMsg(lang === "sw" ? "Andika namba kama MEMA-YYYYMMDD-XXXX" : "Enter a number like MEMA-YYYYMMDD-XXXX");
      return;
    }
    if (lastOrder?.orderNumber === v) {
      setTrackMsg(`${s.trackOk}: ${v}`);
    } else {
      setTrackMsg(`${s.trackMiss} (${v})`);
    }
  }

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-24 sm:px-6">
        {/* Header + lang toggle */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/packages"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold text-muted-foreground transition-all hover:border-accent/50 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {s.back}
          </Link>
          <div className="flex overflow-hidden rounded-full border border-border" role="group" aria-label="Language">
            {(["en", "sw"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={`min-h-[48px] px-5 text-sm font-bold uppercase transition-all ${
                  lang === l ? "bg-accent text-accent-foreground" : "bg-background text-muted-foreground"
                }`}
              >
                {l === "en" ? "EN" : "SW"}
              </button>
            ))}
          </div>
        </div>

        <h1 className="text-3xl font-bold text-foreground md:text-4xl">
          {s.title}{" "}
          <span className="text-accent">
            ({count})
          </span>
        </h1>
        <p className="mt-1 text-muted-foreground">{s.subtitle}</p>

        {/* Trust row */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          {[
            { icon: Truck, top: s.trustFast, sub: s.trustFastSw },
            { icon: ShieldCheck, top: s.trustSecure, sub: s.trustSecureSw },
            { icon: RotateCcw, top: s.trustReturns, sub: s.trustReturnsSw },
          ].map(({ icon: Icon, top, sub }) => (
            <div
              key={top}
              className="flex items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2.5"
            >
              <Icon className="h-5 w-5 shrink-0 text-accent" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-foreground sm:text-sm">{top}</p>
                <p className="truncate text-[11px] text-muted-foreground">{sub}</p>
              </div>
            </div>
          ))}
        </div>

        {!hydrated ? (
          <div className="mt-8 animate-pulse rounded-2xl border border-border bg-card p-8 text-center text-muted-foreground">
            …
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-border bg-card p-10 text-center">
            <ShoppingCart className="mx-auto mb-3 h-14 w-14 text-muted-foreground" />
            <p className="text-lg font-bold text-foreground">{s.empty}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{s.emptyHint}</p>
            <button
              type="button"
              onClick={() => router.push("/packages")}
              className="mt-5 inline-flex min-h-[48px] items-center rounded-full bg-accent px-8 text-base font-bold text-accent-foreground transition-all hover:opacity-90"
            >
              {s.browse}
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_400px]">
            {/* Items */}
            <section aria-label={s.title} className="space-y-3">
              {items.map((line) => (
                <div
                  key={line.product.id}
                  className="flex gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-foreground">
                      {lang === "sw" ? line.product.name.sw : line.product.name.en}
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-accent">
                      {formatTZS(line.product.priceTZS)}
                    </p>
                    <div className="mt-2 flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQty(line.product.id, line.qty - 1)}
                        className="flex h-[48px] w-[48px] items-center justify-center rounded-full border border-border transition-all hover:border-accent/50"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span aria-live="polite" className="w-10 text-center font-bold tabular-nums">
                        {line.qty}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQty(line.product.id, line.qty + 1)}
                        className="flex h-[48px] w-[48px] items-center justify-center rounded-full border border-border transition-all hover:border-accent/50"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove item"
                        onClick={() => remove(line.product.id)}
                        className="ml-2 flex h-[48px] w-[48px] items-center justify-center rounded-full text-accent transition-all hover:bg-accent/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-bold tabular-nums text-foreground">
                    {formatTZS(line.product.priceTZS * line.qty)}
                  </p>
                </div>
              ))}
              <button
                type="button"
                onClick={clear}
                className="min-h-[48px] rounded-full px-4 text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
              >
                {lang === "sw" ? "Futa kikapu" : "Clear cart"}
              </button>
            </section>

            {/* Summary + checkout */}
            <div className="space-y-4">
              <section className="rounded-2xl border border-border bg-card p-5">
                <label htmlFor="promo-input" className="mb-1 block text-sm font-semibold text-foreground">
                  {s.promoLabel}
                </label>
                {promoCode ? (
                  <div className="flex min-h-[48px] items-center justify-between rounded-xl bg-accent/10 px-3">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-accent">
                      <Tag className="h-4 w-4" />
                      {promoCode}
                    </span>
                    <button
                      type="button"
                      onClick={clearPromo}
                      className="min-h-[48px] px-2 text-sm font-semibold text-muted-foreground hover:text-accent"
                    >
                      {s.removePromo}
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      id="promo-input"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      onKeyDown={(e) => e.key === "Enter" && handleApplyPromo()}
                      placeholder={s.promoPh}
                      autoComplete="off"
                      className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3 font-mono text-sm uppercase text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="min-h-[48px] shrink-0 rounded-full bg-foreground px-5 text-sm font-bold text-background transition-all hover:opacity-90"
                    >
                      {s.apply}
                    </button>
                  </div>
                )}
                {promoError && (
                  <p role="alert" className="mt-1 text-xs font-medium text-accent">
                    {promoError}
                  </p>
                )}

                <dl className="mt-4 space-y-1.5 border-t border-border pt-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">{s.subtotal}</dt>
                    <dd className="font-semibold tabular-nums">{formatTZS(subtotalTZS)}</dd>
                  </div>
                  {discountTZS > 0 && (
                    <div className="flex justify-between text-accent">
                      <dt>{s.discount}{promoCode ? ` (${promoCode})` : ""}</dt>
                      <dd className="font-semibold tabular-nums">−{formatTZS(discountTZS)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">{s.delivery}</dt>
                    <dd className="font-semibold">{freeDelivery ? s.deliveryFree : s.deliveryCalc}</dd>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 text-lg font-bold">
                    <dt>{s.total}</dt>
                    <dd className="tabular-nums text-accent">{formatTZS(totalTZS)}</dd>
                  </div>
                </dl>
                <p className="mt-1 text-[11px] text-muted-foreground">TZS only · {s.payRow}: M-Pesa / Airtel / Tigo · Visa / Mastercard · COD</p>
              </section>

              <section aria-label={s.checkoutTitle}>
                <h2 className="mb-2 text-base font-bold text-foreground">{s.checkoutTitle}</h2>
                <MpesaCheckout
                  lang={lang}
                  onSuccess={(orderId) => toast.success(`${s.orderPlaced}: ${orderId}`)}
                />
              </section>

              {/* Track order */}
              <section className="rounded-2xl border border-border bg-card p-5">
                <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
                  <PackageSearch className="h-5 w-5 text-accent" />
                  {s.trackTitle}
                </h2>
                <div className="mt-2 flex gap-2">
                  <input
                    value={trackInput}
                    onChange={(e) => setTrackInput(e.target.value.toUpperCase())}
                    placeholder={s.trackPh}
                    autoComplete="off"
                    aria-label={s.trackTitle}
                    className="min-h-[48px] w-full rounded-xl border border-border bg-background px-3 font-mono text-sm uppercase text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                  <button
                    type="button"
                    onClick={handleTrack}
                    className="min-h-[48px] shrink-0 rounded-full bg-foreground px-5 text-sm font-bold text-background transition-all hover:opacity-90"
                  >
                    {s.trackBtn}
                  </button>
                </div>
                {trackMsg && (
                  <p role="status" className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {trackMsg}
                  </p>
                )}
              </section>

              {/* Help */}
              <section className="rounded-2xl bg-accent p-5 text-accent-foreground">
                <p className="flex items-center gap-2 text-sm font-bold">
                  <Phone className="h-4 w-4" /> {s.help}
                </p>
                <a
                  href="https://wa.me/255763444442?text=Hello%20MEMA!%20I%20need%20help%20with%20my%20order."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-accent transition-all hover:opacity-90"
                >
                  <MessageCircle className="h-4 w-4" />
                  {s.helpCta}
                </a>
                <p className="mt-2 text-center text-xs opacity-90">
                  {s.shopLine}{" "}
                  <a href="tel:+255655210316" className="font-bold underline">+255 655 210 316</a>
                  {" · "}
                  <a href="tel:+255759210314" className="font-bold underline">+255 759 210 314</a>
                </p>
              </section>
            </div>
          </div>
        )}
      </div>
      <Footer />
    </main>
  );
}
