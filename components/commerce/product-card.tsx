"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Check, Eye, Gift, Phone, ShoppingCart } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatTZS, type IProduct, type ProductCategory } from "@/lib/data/products"
import { useCart } from "@/hooks/use-cart"
import { cn } from "@/lib/utils"

export type CommerceLang = "en" | "sw"

const SUPPORT_PHONE_HREF = "tel:+255655210316"
const CONTACT_HREF = "/#contact"
/** Lipa mdogo mdogo instalments are offered on higher-ticket devices. */
const LIPA_THRESHOLD_TZS = 100000

const CATEGORY_LABEL: Record<ProductCategory, { en: string; sw: string }> = {
  m2m: { en: "M2M & IoT", sw: "M2M na IoT" },
  fwa: { en: "FWA Router", sw: "Ruta ya FWA" },
  fibre: { en: "VodaFibre", sw: "VodaFibre" },
  sme: { en: "SME Bundle", sw: "Kifurushi SME" },
  agri: { en: "M-Kulima", sw: "M-Kulima" },
  lipa: { en: "Lipa na M-Pesa", sw: "Lipa na M-Pesa" },
}

function useInView<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T>(null)
  const [isVisible, setIsVisible] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [threshold])
  return { ref, isVisible }
}

export interface ProductCardProps {
  product: IProduct
  lang?: CommerceLang
  /** Stagger index inside a grid — drives the entrance delay. */
  index?: number
}

function discountPercent(priceTZS: number, oldPriceTZS?: number): number | null {
  if (!oldPriceTZS || !Number.isFinite(oldPriceTZS) || oldPriceTZS <= priceTZS) return null
  return Math.round(((oldPriceTZS - priceTZS) / oldPriceTZS) * 100)
}

/**
 * Smarsh-pattern product card: image → category → name → specs →
 * TZS price (+ strikethrough + -% badge) → bonus → dual CTA
 * (Buy now via phone + Add to cart) → Lipa mdogo mdogo hint.
 */
export function ProductCard({ product, lang = "en", index = 0 }: ProductCardProps) {
  if (!product || typeof product.id !== "string" || product.id === "") {
    throw new Error("[ProductCard] product with a non-empty id is required")
  }
  if (!Number.isFinite(product.priceTZS) || product.priceTZS < 0) {
    throw new Error("[ProductCard] product.priceTZS must be a finite number >= 0")
  }

  const { ref, isVisible } = useInView<HTMLDivElement>()
  const { addItem, isInCart } = useCart()
  const [justAdded, setJustAdded] = useState(false)

  const name = lang === "sw" ? product.name.sw : product.name.en
  const badge = lang === "sw" ? (product.badgeSw ?? product.badge) : product.badge
  const bonus = lang === "sw" ? (product.bonusSw ?? product.bonus) : product.bonus
  const category = CATEGORY_LABEL[product.category]?.[lang] ?? product.category
  const percent = discountPercent(product.priceTZS, product.oldPriceTZS)
  const inCart = isInCart(product.id)
  const showLipaHint = product.priceTZS >= LIPA_THRESHOLD_TZS && product.category !== "lipa"
  const specsLine = product.specs.slice(0, 3).join(" · ")
  // HeroImage-style fallback (see hero-slider-v2:226-242): never a broken tile.
  // Primary src keeps spaces URL-encoded; fallback is a guaranteed local asset.
  // Fix T14: avoid double-encoding — decode first, then encode once.
  const primarySrc = encodeURI(decodeURI(product.image))
  const fallbackSrc = "/placeholder.svg"
  const [imgSrc, setImgSrc] = useState(primarySrc)
  useEffect(() => setImgSrc(primarySrc), [primarySrc])

  const handleAdd = () => {
    addItem(
      {
        id: product.id,
        slug: product.slug,
        kind: "product",
        name,
        priceTZS: product.priceTZS,
        image: product.image,
      },
      1,
    )
    setJustAdded(true)
    window.setTimeout(() => setJustAdded(false), 1800)
  }

  return (
    <div
      ref={ref}
      className={cn(
        "transition-all duration-700",
        isVisible ? "translate-y-0 opacity-100" : "translate-y-12 opacity-0",
      )}
      style={{ transitionDelay: `${Math.max(0, Math.floor(index)) * 80}ms` }}
    >
      <Card className="group relative flex flex-col gap-0 overflow-hidden rounded-2xl border-border bg-card py-0 shadow-[0_1px_3px_rgb(48_54_60/0.06),0_8px_24px_-8px_rgb(48_54_60/0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_2px_6px_rgb(48_54_60/0.08),0_20px_44px_-12px_rgb(48_54_60/0.18)]">
        {/* Image — hover zoom + desktop-only quick preview overlay */}
        <div className="relative h-56 w-full overflow-hidden bg-secondary/50">
          <Image
            src={imgSrc}
            alt={name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-110"
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={() => {
              if (imgSrc !== fallbackSrc) setImgSrc(fallbackSrc)
            }}
          />
          {badge ? (
            <div className="absolute right-3 top-3 z-10">
              <Badge className="rounded-full bg-[#E60000] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#E60000]">
                {badge}
              </Badge>
            </div>
          ) : null}
          {percent !== null ? (
            <div className="absolute left-3 top-3 z-10">
              <Badge className="rounded-full bg-[#111111] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#111111]">
                -{percent}%
              </Badge>
            </div>
          ) : null}
          {/* Desktop hover preview — hidden on touch */}
          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 hidden translate-y-2 items-center justify-center gap-2 rounded-xl bg-black/60 py-2 text-xs font-semibold uppercase tracking-wider text-white opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 lg:flex">
            <Eye className="h-4 w-4" aria-hidden />
            {lang === "sw" ? "Hakiki haraka" : "Quick preview"}
          </div>
        </div>

        <CardContent className="flex min-w-0 flex-1 flex-col px-5 pb-5 pt-4">
          <p className="mb-1 min-w-0 text-xs font-bold uppercase tracking-[0.14em] text-[#E60000]">
            {category}
          </p>
          <h3
            className="mb-2 text-lg font-bold leading-snug text-foreground"
            style={{ fontFamily: "'Syne', sans-serif" }}
          >
            {name}
          </h3>
          {specsLine ? <p className="mb-3 text-[13px] leading-relaxed text-muted-foreground">{specsLine}</p> : null}

          {/* Price row — bold TZS + strikethrough + bonus */}
          <div className="mb-1 flex min-w-0 flex-wrap items-baseline gap-x-2">
            <span
              className="text-2xl font-extrabold text-foreground"
              style={{ fontFamily: "'Syne', sans-serif" }}
            >
              {formatTZS(product.priceTZS)}
            </span>
            {product.oldPriceTZS && product.oldPriceTZS > product.priceTZS ? (
              <span className="text-sm text-muted-foreground line-through">
                {formatTZS(product.oldPriceTZS)}
              </span>
            ) : null}
          </div>
          {bonus ? (
            <p className="mb-3 flex min-w-0 items-start gap-1.5 text-[13px] font-semibold text-emerald-700">
              <Gift className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {bonus}
            </p>
          ) : (
            <span className="mb-3" aria-hidden />
          )}

          {/* Dual CTA — 48px targets */}
          <div className="mt-auto grid min-w-0 grid-cols-2 gap-2">
            <Button
              asChild
              className="h-12 min-w-0 rounded-full bg-[#E60000] text-sm font-bold uppercase tracking-wide text-white shadow-[0_8px_32px_-8px_rgb(230_0_0/0.35)] hover:bg-[#B91C1C]"
            >
              <a href={SUPPORT_PHONE_HREF} aria-label={`${lang === "sw" ? "Nunua sasa" : "Buy now"} — ${name}`}>
                <Phone className="h-4 w-4" aria-hidden />
                {lang === "sw" ? "Nunua" : "Buy now"}
              </a>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleAdd}
              aria-live="polite"
              className={cn(
                "h-12 min-w-0 rounded-full border text-sm font-bold uppercase tracking-wide transition-colors",
                inCart || justAdded
                  ? "border-emerald-700 bg-emerald-50 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-700"
                  : "border-border text-foreground hover:border-[#E60000] hover:bg-[#E60000] hover:text-white",
              )}
            >
              {inCart || justAdded ? (
                <Check className="h-4 w-4" aria-hidden />
              ) : (
                <ShoppingCart className="h-4 w-4" aria-hidden />
              )}
              {justAdded
                ? lang === "sw"
                  ? "Imetumwa!"
                  : "Added!"
                : lang === "sw"
                  ? "Weka"
                  : "Add to cart"}
            </Button>
          </div>

          {showLipaHint ? (
            <p className="mt-2.5 text-center text-xs text-muted-foreground">
              {lang === "sw" ? (
                <>
                  Lipa <span className="font-semibold text-foreground">mdogo mdogo</span> na M-Pesa —{" "}
                  <a href={CONTACT_HREF} className="font-semibold text-[#E60000] underline-offset-2 hover:underline">
                    uliza
                  </a>
                </>
              ) : (
                <>
                  <span className="font-semibold text-foreground">Lipa mdogo mdogo</span> with M-Pesa available —{" "}
                  <a href={CONTACT_HREF} className="font-semibold text-[#E60000] underline-offset-2 hover:underline">
                    ask us
                  </a>
                </>
              )}
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}

export default ProductCard
