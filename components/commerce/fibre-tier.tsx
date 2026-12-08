"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Crown, Home, Infinity as InfinityIcon, Plus, Router, Wrench } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatTZS, type FibreTierLevel, type IFibreTier } from "@/lib/data/products"
import { useCart } from "@/hooks/use-cart"
import { cn } from "@/lib/utils"
import type { CommerceLang } from "./product-card"

const CONTACT_HREF = "/#contact"
const COVERAGE_HREF = "/#contact"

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

const TIER_META: Record<
  FibreTierLevel,
  { en: string; sw: string; blurbEn: string; blurbSw: string; icon: typeof Home; featured: boolean }
> = {
  Essential: {
    en: "Essential",
    sw: "Muhimu",
    blurbEn: "Everyday browsing, school & remote work",
    blurbSw: "Kuvinjari, shule na kazi za nyumbani",
    icon: Home,
    featured: false,
  },
  Family: {
    en: "Family",
    sw: "Familia",
    blurbEn: "Streaming, gaming & smart-home devices",
    blurbSw: "Streaming, michezo na vifaa vya nyumbani",
    icon: Router,
    featured: true,
  },
  Premium: {
    en: "Premium",
    sw: "Premium",
    blurbEn: "Creators, heavy 4K & busy offices",
    blurbSw: "Wabunifu, 4K nzito na ofisi zenye shughuli",
    icon: Crown,
    featured: false,
  },
}

export interface FibreTierCardProps {
  tier: IFibreTier
  lang?: CommerceLang
  /** Stagger index inside a grid — drives the entrance delay. */
  index?: number
}

/**
 * VodaFibre tier card: Essential / Family / Premium with download
 * speed, monthly price, free-router promise and a coverage CTA.
 * Family is the featured (red) tier.
 */
export function FibreTierCard({ tier, lang = "en", index = 0 }: FibreTierCardProps) {
  if (!tier || typeof tier.id !== "string" || !tier.id.length) {
    throw new Error("[FibreTierCard] tier with a non-empty id is required")
  }
  if (!Number.isFinite(tier.priceTZS) || tier.priceTZS < 0) {
    throw new Error("[FibreTierCard] tier.priceTZS must be a finite number >= 0")
  }
  if (!Number.isFinite(tier.downMbps) || tier.downMbps <= 0) {
    throw new Error("[FibreTierCard] tier.downMbps must be a finite number > 0")
  }

  const { ref, isVisible } = useInView<HTMLDivElement>()
  const { addItem, isInCart } = useCart()
  const [justAdded, setJustAdded] = useState(false)

  const meta = TIER_META[tier.tier]
  if (!meta) {
    throw new Error(`[FibreTierCard] unknown tier level: ${String(tier.tier)}`)
  }
  const TierIcon = meta.icon
  const name = lang === "sw" ? tier.name.sw : tier.name.en
  const inCart = isInCart(`fibre-${tier.id}`)

  const handleAdd = () => {
    addItem(
      {
        id: `fibre-${tier.id}`,
        slug: `vodafibre-${tier.id.toLowerCase()}`,
        kind: "fibre",
        name,
        priceTZS: tier.priceTZS,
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
          meta.featured
            ? "border-2 border-[#E60000]/50 bg-[#E60000]/[0.03] shadow-[0_8px_32px_-8px_rgb(230_0_0/0.35)]"
            : "border-border bg-card shadow-[0_1px_3px_rgb(48_54_60/0.06),0_8px_24px_-8px_rgb(48_54_60/0.12)] hover:shadow-[0_2px_6px_rgb(48_54_60/0.08),0_20px_44px_-12px_rgb(48_54_60/0.18)]",
        )}
      >
        {/* Tier band */}
        <div
          className={cn(
            "flex items-center justify-between px-6 py-3",
            meta.featured ? "bg-[#E60000] text-white" : "bg-secondary/60",
          )}
        >
          <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em]">
            <TierIcon className="h-4 w-4" aria-hidden />
            {lang === "sw" ? meta.sw : meta.en}
          </span>
          <Badge
            className={cn(
              "min-w-0 rounded-full px-2.5 py-0.5 text-xs font-bold",
              meta.featured
                ? "bg-white/20 text-white hover:bg-white/20"
                : "bg-[#E60000]/10 text-[#E60000] hover:bg-[#E60000]/10",
            )}
          >
            {tier.id}
          </Badge>
        </div>

        <CardContent className="flex min-w-0 flex-1 flex-col px-6 pb-6 pt-5">
          <p
            className="text-5xl font-extrabold leading-none text-foreground"
            style={{ fontFamily: "'Syne', sans-serif" }}
          >
            {tier.downMbps}
            <span className="ml-1 text-base font-bold text-muted-foreground">Mbps</span>
          </p>
          <p className="mb-1 mt-2 text-sm font-semibold text-foreground">{name}</p>
          <p className="mb-4 text-[13px] text-muted-foreground">
            {lang === "sw" ? meta.blurbSw : meta.blurbEn}
          </p>

          <div className="mb-5 flex items-baseline gap-1.5">
            <span
              className="text-2xl font-extrabold text-[#E60000]"
              style={{ fontFamily: "'Syne', sans-serif" }}
            >
              {formatTZS(tier.priceTZS)}
            </span>
            <span className="text-sm text-muted-foreground">
              /{lang === "sw" ? "mwezi" : "mo"}
            </span>
          </div>

          <ul className="mb-6 space-y-2">
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <Router className="h-4 w-4 shrink-0 text-[#E60000]" aria-hidden />
              <span className="font-medium text-foreground">
                {lang === "sw" ? "Ruta bure + usakinishaji" : "Free router + installation"}
              </span>
            </li>
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <InfinityIcon className="h-4 w-4 shrink-0 text-[#E60000]" aria-hidden />
              {lang === "sw" ? "Data bila kikomo" : "Unlimited data"}
            </li>
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <Wrench className="h-4 w-4 shrink-0 text-[#E60000]" aria-hidden />
              {lang === "sw" ? "Msaada wa kiufundi 24/7" : "24/7 technical support"}
            </li>
          </ul>

          {/* 48px dual CTA: coverage check + add */}
          <div className="mt-auto flex min-w-0 flex-wrap gap-2">
            <Button
              asChild
              className={cn(
                "h-12 min-w-0 flex-1 rounded-full text-sm font-bold uppercase tracking-wide",
                meta.featured
                  ? "bg-[#E60000] text-white shadow-[0_8px_32px_-8px_rgb(230_0_0/0.35)] hover:bg-[#B91C1C]"
                  : "border border-border bg-transparent text-foreground hover:border-[#E60000] hover:bg-[#E60000] hover:text-white",
              )}
            >
              <a
                href={COVERAGE_HREF}
                aria-label={`${lang === "sw" ? "Angalia coverage" : "Check coverage"} — ${name}`}
              >
                {lang === "sw" ? "Angalia coverage" : "Check coverage"}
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
                  : "bg-[#111111] text-white hover:bg-[#E60000]",
              )}
            >
              {inCart || justAdded ? (
                <Check className="h-5 w-5" aria-hidden />
              ) : (
                <Plus className="h-5 w-5" aria-hidden />
              )}
            </Button>
          </div>
          <a
            href={CONTACT_HREF}
            className="mt-2.5 text-center text-xs text-muted-foreground underline-offset-2 hover:text-[#E60000] hover:underline"
          >
            {lang === "sw" ? "Fibre inapatikana kwako? Uliza" : "Is fibre live in your area? Ask us"}
          </a>
        </CardContent>
      </Card>
    </div>
  )
}

/** Alias kept for the T7 file contract (`fibre-tier.tsx` default import). */
export const FibreTier = FibreTierCard
export default FibreTierCard
