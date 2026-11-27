"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Gift, Plus, Star } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatTZS, type IPackage } from "@/lib/data/products"
import { useCart } from "@/hooks/use-cart"
import { cn } from "@/lib/utils"
import type { CommerceLang } from "./product-card"

const CONTACT_HREF = "/#contact"

function useInView<T extends HTMLElement>(threshold = 0.1) {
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

export interface PackageCardProps {
  pkg: IPackage
  lang?: CommerceLang
  /** Stagger index inside a grid — drives the entrance delay. */
  index?: number
}

/**
 * Unlimited FWA package card. The popular pack gets the red
 * treatment: red ring, red-tinted surface, red glow + Popular pill.
 */
export function PackageCard({ pkg, lang = "en", index = 0 }: PackageCardProps) {
  if (!pkg || typeof pkg.id !== "string" || pkg.id === "") {
    throw new Error("[PackageCard] pkg with a non-empty id is required")
  }
  if (!Number.isFinite(pkg.priceTZS) || pkg.priceTZS < 0) {
    throw new Error("[PackageCard] pkg.priceTZS must be a finite number >= 0")
  }

  const { ref, isVisible } = useInView<HTMLDivElement>()
  const { addItem, isInCart } = useCart()
  const [justAdded, setJustAdded] = useState(false)

  const name = lang === "sw" ? pkg.name.sw : pkg.name.en
  const bonus = lang === "sw" ? pkg.bonusSw : pkg.bonus
  const popular = pkg.popular === true
  const inCart = isInCart(pkg.id)
  const perMonth = lang === "sw" ? "TZS/mwezi" : "TZS/month"

  const handleAdd = () => {
    addItem(
      {
        id: pkg.id,
        slug: pkg.slug,
        kind: "package",
        name,
        priceTZS: pkg.priceTZS,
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
      <Card
        className={cn(
          "group relative flex min-w-0 flex-col gap-0 overflow-hidden rounded-2xl py-0 transition-all duration-300 hover:-translate-y-1",
          popular
            ? "border-2 border-[#E60000]/50 bg-[#E60000]/[0.03] shadow-[0_8px_32px_-8px_rgb(230_0_0/0.35)]"
            : "border-border bg-card shadow-[0_1px_3px_rgb(48_54_60/0.06),0_8px_24px_-8px_rgb(48_54_60/0.12)] hover:shadow-[0_2px_6px_rgb(48_54_60/0.08),0_20px_44px_-12px_rgb(48_54_60/0.18)]",
        )}
      >
        {popular ? (
          <div className="absolute left-1/2 top-3 z-10 -translate-x-1/2">
            <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-[#E60000] px-4 py-1 text-xs font-bold uppercase tracking-wider text-white">
              <Star className="h-3 w-3" aria-hidden />
              {lang === "sw" ? "Maarufu" : "Popular"}
            </span>
          </div>
        ) : null}

        <CardContent className={cn("flex min-w-0 flex-1 flex-col px-6 pb-6", popular ? "pt-12" : "pt-6")}>
          <Badge
            className={cn(
              "mb-4 w-fit min-w-0 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider hover:bg-[#E60000]/10",
              pkg.network === "5G"
                ? "bg-[#E60000]/10 text-[#E60000]"
                : "bg-secondary text-foreground hover:bg-secondary",
            )}
          >
            {pkg.network}
          </Badge>

          <h3
            className="mb-1 text-lg font-bold leading-snug text-foreground"
            style={{ fontFamily: "'Syne', sans-serif" }}
          >
            {name}
          </h3>
          <p className="mb-4 text-sm text-muted-foreground">
            {lang === "sw" ? "Hadi" : "Up to"} {pkg.speedMbps} Mbps ·{" "}
            {lang === "sw" ? "bila kikomo" : "unlimited"}
          </p>

          <div className="mb-5 flex items-baseline gap-1.5">
            <span
              className="text-3xl font-extrabold text-foreground"
              style={{ fontFamily: "'Syne', sans-serif" }}
            >
              {formatTZS(pkg.priceTZS)}
            </span>
            <span className="text-sm text-muted-foreground">{perMonth}</span>
          </div>

          <ul className="mb-6 space-y-2">
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <Gift className="h-4 w-4 shrink-0 text-[#E60000]" aria-hidden />
              <span className="font-medium text-foreground">{bonus}</span>
            </li>
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <Check className="h-4 w-4 shrink-0 text-[#E60000]" aria-hidden />
              {lang === "sw" ? "Msaada 24/7" : "24/7 support"}
            </li>
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <Check className="h-4 w-4 shrink-0 text-[#E60000]" aria-hidden />
              {lang === "sw" ? "Kifaa bure — mkataba miezi 24" : "Free device on 24-month contract"}
            </li>
          </ul>

          {/* 48px CTA row: select + quick add */}
          <div className="mt-auto flex min-w-0 flex-wrap gap-2">
            <Button
              asChild
              className={cn(
                "h-12 min-w-0 flex-1 rounded-full text-sm font-bold uppercase tracking-wide",
                popular
                  ? "bg-[#E60000] text-white shadow-[0_8px_32px_-8px_rgb(230_0_0/0.35)] hover:bg-[#B91C1C]"
                  : "border border-border bg-transparent text-foreground hover:border-[#E60000] hover:bg-[#E60000] hover:text-white",
              )}
            >
              <a href={CONTACT_HREF} aria-label={`${lang === "sw" ? "Chagua kifurushi" : "Select package"} — ${name}`}>
                {lang === "sw" ? "Chagua" : "Select package"}
              </a>
            </Button>
            <Button
              type="button"
              onClick={handleAdd}
              aria-label={`${lang === "sw" ? "Weka" : "Add"} ${name} ${lang === "sw" ? "kwenye kikapu" : "to cart"}`}
              aria-live="polite"
              className={cn(
                "h-12 w-12 shrink-0 rounded-full p-0",
                inCart || justAdded
                  ? "bg-emerald-700 text-white hover:bg-emerald-700"
                  : "bg-[#E60000] text-white hover:bg-[#B91C1C]",
              )}
            >
              {inCart || justAdded ? (
                <Check className="h-5 w-5" aria-hidden />
              ) : (
                <Plus className="h-5 w-5" aria-hidden />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default PackageCard
