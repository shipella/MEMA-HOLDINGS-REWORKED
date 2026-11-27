"use client"

/**
 * HeroSliderV2 — premium Vodacom red hero (T6).
 *
 * Zero-dependency Framer-Motion equivalent:
 * - framer-motion / lenis are NOT installed (see package.json) so this file
 *   implements the same motion language with CSS + rAF-throttled parallax.
 *   No new dependency → build can never break. If framer-motion is added
 *   later this component keeps working unchanged.
 * - stagger 0.08s, ease cubic-bezier(0.22,1,0.36,1) (lib/tokens.ts `motion`)
 * - clip-reveal headline (masked word reveal), fade-up price + CTA
 * - mouse parallax (rAF throttled) + scroll parallax 0.3–0.5 (rAF throttled)
 * - autoplay 6s + dots + arrows (48px targets), pause on hover/focus
 * - EN/SW ready via `locale` prop, single CTA per slide, white type on
 *   red-mesh dark shell, trust marquee strip, mobile 800x1200 vertical crop
 * - prefers-reduced-motion: static render, no autoplay, no parallax
 *
 * Images resolve from `/images/...` (public/images + root images/ copied
 * on deploy) with Vercel-Blob fallback via onError — never a placeholder.
 */

import { useCallback, useEffect, useRef, useState } from "react"
import Image from "next/image"
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Wifi, Smartphone, Sprout, Building2, Zap } from "lucide-react"
import { colors, motion as motionTokens } from "@/lib/tokens"
import { formatTZS } from "@/lib/data/products"

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const AUTOPLAY_MS = 6000
const EASE_CSS = motionTokens.easeCss // cubic-bezier(0.22,1,0.36,1)
const STAGGER_MS = motionTokens.stagger * 1000 // 80
const SCROLL_FACTOR_BG = 0.3
const SCROLL_FACTOR_FG = 0.5
const MOUSE_FG = 26
const MOUSE_BG = -18

type Locale = "en" | "sw"

interface HeroStat {
  label: { en: string; sw: string }
  value: string
}

interface HeroSlide {
  id: string
  eyebrow: { en: string; sw: string }
  /** Use `|` to mark the accent word, e.g. "Lightning-Fast |5G|" */
  title: { en: string; sw: string }
  subtitle: { en: string; sw: string }
  priceLabel: { en: string; sw: string }
  priceTZS: number | null
  priceDisplay: { en: string; sw: string }
  priceNote: { en: string; sw: string }
  cta: { en: string; sw: string }
  ctaLink: string
  image: string
  fallbackImage: string
  alt: string
  agriAccent?: boolean
  stats: HeroStat[]
}

const SLIDES: HeroSlide[] = [
  {
    id: "5g-fwa",
    eyebrow: { en: "5G Fixed Wireless Access", sw: "Intaneti ya 5G Nyumbani" },
    title: { en: "Lightning-Fast |5G| Home Internet", sw: "Intaneti ya |5G| ya Kasi Nyumbani" },
    subtitle: {
      en: "Plug-and-play 5G router with unlimited data. No trenching, no waiting — online today.",
      sw: "Ruta ya 5G yenye data bila kikomo. Hakuna kuchimba — unawashwa leo.",
    },
    priceLabel: { en: "5G Ultimate · 350 Mbps", sw: "5G Ultimate · 350 Mbps" },
    priceTZS: 120000,
    priceDisplay: { en: "TSh 120,000/mo", sw: "TSh 120,000/mwezi" },
    priceNote: { en: "Unlimited · Free 5G SIM + setup", sw: "Bila kikomo · Laini ya 5G bure" },
    cta: { en: "Get 5G Home Internet", sw: "Pata Intaneti ya 5G" },
    ctaLink: "#packages",
    image: "/assets/img/router-5g.png",
    fallbackImage:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/hi-vodacom-x25-max.png-dzPW9SZ88QMIb31fShzeCtWbtO5vYr.webp",
    alt: "Vodacom 5G home router",
    stats: [
      { label: { en: "Speed", sw: "Kasi" }, value: "350 Mbps" },
      { label: { en: "Data", sw: "Data" }, value: "Unlimited" },
      { label: { en: "Setup", sw: "Usakinishaji" }, value: "Same-day" },
    ],
  },
  {
    id: "sme-routers",
    eyebrow: { en: "SME & Home Routers", sw: "Ruta za SME & Nyumbani" },
    title: { en: "Routers for every |business|", sw: "Ruta kwa kila |biashara|" },
    subtitle: {
      en: "4G from TSh 50,000/mo · 5G from TSh 120,000/mo. ATEL, ZTE & Nokia with free delivery in Dar.",
      sw: "4G kuanzia TSh 50,000/mwezi · 5G kuanzia TSh 120,000/mwezi. Usafirishaji bure Dar.",
    },
    priceLabel: { en: "4G & 5G plans", sw: "Vifurushi vya 4G & 5G" },
    priceTZS: 50000,
    priceDisplay: { en: "From TSh 50,000/mo", sw: "Kuanzia TSh 50,000/mwezi" },
    priceNote: { en: "5G from TSh 120,000/mo · 6+ models", sw: "5G kuanzia TSh 120,000 · Miundo 6+" },
    cta: { en: "Shop Routers", sw: "Nunua Ruta" },
    ctaLink: "#products",
    image: "/assets/img/router-atel.png",
    fallbackImage:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ZTE%20MC888-xAwZOA57fcDv2sZEATxmvcWOWGbq5i.jpeg",
    alt: "ATEL 5G router for SME and home",
    stats: [
      { label: { en: "4G Plans", sw: "4G" }, value: "From 50K" },
      { label: { en: "5G Plans", sw: "5G" }, value: "From 120K" },
      { label: { en: "Devices", sw: "Vifaa" }, value: "6+ Models" },
    ],
  },
  {
    id: "lipa",
    eyebrow: { en: "Lipa na M-Pesa", sw: "Lipa na M-Pesa" },
    title: { en: "Get paid in |24 hours|", sw: "Pokea malipo kwa |saa 24|" },
    subtitle: {
      en: "Free Till registration for shops, salons & restaurants. QR stand included — no hardware to buy.",
      sw: "Usajili bure wa Till kwa maduka na saluni. Kibao cha QR bure — hakuna kifaa cha kununua.",
    },
    priceLabel: { en: "Till registration", sw: "Usajili wa Till" },
    priceTZS: 0,
    priceDisplay: { en: "FREE", sw: "BURE" },
    priceNote: { en: "Till number in 24h · Free QR stand", sw: "Namba ya Till kwa 24h · QR bure" },
    cta: { en: "Get Your Till Free", sw: "Pata Till Bure" },
    ctaLink: "#services",
    image: "/assets/img/vodacom-mpesa.jpg",
    fallbackImage: "/assets/img/lipa-front.png",
    alt: "Lipa na M-Pesa Till QR payment",
    stats: [
      { label: { en: "Cost", sw: "Gharama" }, value: "Free" },
      { label: { en: "Delivery", sw: "Upatikanaji" }, value: "24 Hours" },
      { label: { en: "Network", sw: "Mtandao" }, value: "M-Pesa" },
    ],
  },
  {
    id: "vodafibre",
    eyebrow: { en: "VodaFibre · VF100", sw: "VodaFibre · VF100" },
    title: { en: "Fibre that never |slows down|", sw: "Fibre isiyopungua |kasi|" },
    subtitle: {
      en: "100 Mbps unlimited fibre with free router + installation. Check coverage in Masaki, Mikocheni & Upanga.",
      sw: "Fibre 100 Mbps bila kikomo na ruta bure. Angalia ufunikaji Masaki, Mikocheni na Upanga.",
    },
    priceLabel: { en: "VF100 · 100 Mbps Family", sw: "VF100 · 100 Mbps Familia" },
    priceTZS: 130000,
    priceDisplay: { en: "TSh 130,000/mo", sw: "TSh 130,000/mwezi" },
    priceNote: { en: "Free router + installation · 30 days", sw: "Ruta bure + usakinishaji · Siku 30" },
    cta: { en: "Check Fibre Coverage", sw: "Angalia Ufunikaji" },
    ctaLink: "#packages",
    image: "/assets/img/vodacom-logo.png",
    fallbackImage:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/hi-vodacom-x25-max.png-dzPW9SZ88QMIb31fShzeCtWbtO5vYr.webp",
    alt: "VodaFibre home fibre connection",
    stats: [
      { label: { en: "Speed", sw: "Kasi" }, value: "100 Mbps" },
      { label: { en: "Router", sw: "Ruta" }, value: "Free" },
      { label: { en: "Install", sw: "Ufungaji" }, value: "Free" },
    ],
  },
  {
    id: "mkulima",
    eyebrow: { en: "M-Kulima · Agri Marketplace", sw: "M-Kulima · Soko la Kilimo" },
    title: { en: "From farm gate to |your gate|", sw: "Kutoka shambani hadi |mlangoni|" },
    subtitle: {
      en: "Beans, grains, pulses, oilseeds, spices & the 4Cs — graded, weighed and delivered from EAGC partner farms.",
      sw: "Maharage, nafaka, kunde, alizeti, viungo na 4Cs — vilivyopimwa kutoka mashamba ya EAGC.",
    },
    priceLabel: { en: "100 kg bags · farm-gate sourced", sw: "Magunia 100 kg · Kutoka shambani" },
    priceTZS: 95000,
    priceDisplay: { en: "From TSh 95,000", sw: "Kuanzia TSh 95,000" },
    priceNote: { en: "Moisture tested · Dar delivery available", sw: "Imepimwa unyevu · Usafirishaji Dar" },
    cta: { en: "Shop the Harvest", sw: "Nunua Mazao" },
    ctaLink: "#agri",
    image: "/images/agri-beans.jpg",
    fallbackImage:
      "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/MEMA%20AGRI%20PAGE%201-7K1f1ertq5fnjTtJHwYQjP0YQYGf9z.jpeg",
    alt: "M-Kulima graded beans harvest",
    agriAccent: true,
    stats: [
      { label: { en: "Categories", sw: "Aina" }, value: "6" },
      { label: { en: "Sourcing", sw: "Chanzo" }, value: "Co-op direct" },
      { label: { en: "Since", sw: "Tangu" }, value: "2014" },
    ],
  },
]

const TRUST_ITEMS = [
  "Official Vodacom Partner",
  "350 Mbps 5G",
  "Free delivery in Dar",
  "M-Pesa Till in 24h",
  "Free fibre router",
  "EAGC partner farms",
  "24/7 support",
]

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Split `Lightning |5G| fast` into plain + accent segments for clip-reveal. */
function splitAccent(title: string): Array<{ text: string; accent: boolean }> {
  const parts = title.split("|")
  if (parts.length === 1) return [{ text: title, accent: false }]
  return parts
    .map((p, i) => ({ text: p, accent: i % 2 === 1 }))
    .filter((s) => s.text.length > 0)
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    setReduced(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])
  return reduced
}

/** Image with Blob fallback — never renders a broken/placeholder tile. */
function HeroImage({ src, fallback, alt, priority }: { src: string; fallback: string; alt: string; priority: boolean }) {
  const [current, setCurrent] = useState(src)
  useEffect(() => setCurrent(src), [src])
  return (
    <Image
      src={current}
      alt={alt}
      fill
      priority={priority}
      sizes="(max-width: 1024px) 100vw, 560px"
      className="object-cover"
      onError={() => {
        if (current !== fallback) setCurrent(fallback)
      }}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

interface HeroSliderV2Props {
  locale?: Locale
}

/**
 * Premium red hero slider v2 — dark shell, white type, single CTA.
 * @param locale - "en" (default) or "sw" for Swahili copy
 */
export default function HeroSliderV2({ locale = "en" }: HeroSliderV2Props) {
  const safeLocale: Locale = locale === "sw" ? "sw" : "en"
  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(false)
  const [animating, setAnimating] = useState(false)
  const [mouse, setMouse] = useState({ x: 0, y: 0 })
  const [scrollY, setScrollY] = useState(0)

  const sectionRef = useRef<HTMLElement>(null)
  const mouseRaf = useRef<number | null>(null)
  const scrollRaf = useRef<number | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const animTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const reducedMotion = usePrefersReducedMotion()
  const slide = SLIDES[current]
  const Icon = [Wifi, Building2, Smartphone, MapPin, Sprout][current] ?? Zap
  const accent = slide.agriAccent ? colors.agri : colors.primary

  /* ----- navigation (guarded, no queue pile-up) ----- */
  const goTo = useCallback(
    (index: number) => {
      const next = ((index % SLIDES.length) + SLIDES.length) % SLIDES.length
      if (next === current) return
      if (reducedMotion) {
        setCurrent(next)
        return
      }
      if (animating) return
      setAnimating(true)
      setCurrent(next)
      if (animTimer.current) clearTimeout(animTimer.current)
      animTimer.current = setTimeout(() => setAnimating(false), 650)
    },
    [current, animating, reducedMotion]
  )

  const next = useCallback(() => goTo(current + 1), [current, goTo])
  const prev = useCallback(() => goTo(current - 1), [current, goTo])

  /* ----- autoplay 6s, paused on hover/focus/hidden/reduced ----- */
  useEffect(() => {
    if (paused || reducedMotion) return
    timerRef.current = setInterval(() => {
      if (!document.hidden) next()
    }, AUTOPLAY_MS)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [next, paused, reducedMotion, current])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
      if (animTimer.current) clearTimeout(animTimer.current)
      if (mouseRaf.current) cancelAnimationFrame(mouseRaf.current)
      if (scrollRaf.current) cancelAnimationFrame(scrollRaf.current)
    }
  }, [])

  /* ----- mouse parallax — rAF throttled ----- */
  const onMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (reducedMotion || !sectionRef.current) return
      if (mouseRaf.current) return
      const rect = sectionRef.current.getBoundingClientRect()
      const cx = e.clientX - rect.left
      const cy = e.clientY - rect.top
      mouseRaf.current = requestAnimationFrame(() => {
        setMouse({ x: cx / rect.width - 0.5, y: cy / rect.height - 0.5 })
        mouseRaf.current = null
      })
    },
    [reducedMotion]
  )

  /* ----- scroll parallax 0.3 (bg) / 0.5 (fg) — rAF throttled ----- */
  useEffect(() => {
    if (reducedMotion) return
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      scrollRaf.current = requestAnimationFrame(() => {
        if (sectionRef.current) {
          const r = sectionRef.current.getBoundingClientRect()
          // progress of hero through viewport → 0..1 drift
          const p = Math.min(Math.max(-r.top / Math.max(r.height, 1), 0), 1)
          setScrollY(p * 160)
        }
        ticking = false
      })
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [reducedMotion])

  /* ----- keyboard ----- */
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowRight") next()
      if (e.key === "ArrowLeft") prev()
    },
    [next, prev]
  )

  /* ----- touch swipe (mobile): 40px horizontal threshold ----- */
  const touchX = useRef<number | null>(null)
  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchX.current = e.touches[0]?.clientX ?? null
  }, [])
  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (touchX.current === null) return
      const endX = e.changedTouches[0]?.clientX ?? touchX.current
      const dx = endX - touchX.current
      touchX.current = null
      if (Math.abs(dx) < 40) return
      if (dx < 0) next()
      else prev()
    },
    [next, prev]
  )

  const priceLine = (() => {
    if (slide.priceTZS === 0) return slide.priceDisplay[safeLocale]
    if (slide.id === "sme-routers") return safeLocale === "sw" ? "Kuanzia TSh 50,000/mwezi" : "From TSh 50,000/mo"
    if (slide.id === "mkulima") return safeLocale === "sw" ? "Kuanzia TSh 95,000" : "From TSh 95,000"
    if (typeof slide.priceTZS === "number") return `${formatTZS(slide.priceTZS)}/mo`
    return slide.priceDisplay[safeLocale]
  })()

  return (
    <section
      ref={sectionRef}
      id="home"
      aria-roledescription="carousel"
      aria-label={safeLocale === "sw" ? "Matangazo makuu" : "Featured offers"}
      onMouseMove={onMouseMove}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="relative w-full overflow-hidden bg-[#16191D] text-white"
    >
      {/* red mesh atmosphere */}
      <div aria-hidden className="absolute inset-0">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 50% at 15% 10%, rgb(230 0 0 / 0.28), transparent 70%), radial-gradient(50% 45% at 85% 15%, rgb(236 64 64 / 0.2), transparent 70%), radial-gradient(70% 60% at 50% 100%, rgb(122 0 0 / 0.32), transparent 70%)",
            transform: reducedMotion
              ? undefined
              : `translate(${mouse.x * MOUSE_BG}px, ${scrollY * SCROLL_FACTOR_BG}px)`,
            transition: "transform 0.4s cubic-bezier(0.22,1,0.36,1)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage: `linear-gradient(rgb(255 255 255 / 0.5) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.5) 1px, transparent 1px)`,
            backgroundSize: "64px 64px",
          }}
        />
        {/* floating blobs */}
        <div
          className="absolute -left-24 top-1/4 h-72 w-72 rounded-full opacity-30 blur-3xl"
          style={{
            backgroundColor: accent,
            transform: reducedMotion ? undefined : `translate(${mouse.x * 44}px, ${mouse.y * 44}px)`,
            transition: "transform 0.5s cubic-bezier(0.22,1,0.36,1), background-color 0.6s",
          }}
        />
        <div
          className="absolute -right-28 bottom-1/4 h-[26rem] w-[26rem] rounded-full opacity-20 blur-3xl"
          style={{
            backgroundColor: "#EC4040",
            transform: reducedMotion ? undefined : `translate(${mouse.x * -34}px, ${mouse.y * -34}px)`,
            transition: "transform 0.5s cubic-bezier(0.22,1,0.36,1)",
          }}
        />
      </div>

      {/* content */}
      <div
        className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-5 pb-28 pt-24 sm:px-6 md:pt-28 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14 lg:pb-32 lg:pt-32"
        style={
          reducedMotion
            ? undefined
            : { transform: `translateY(${scrollY * 0.08}px)`, transition: "transform 0.3s ease-out" }
        }
      >
        {/* left — copy with stagger clip-reveal */}
        <div key={slide.id} className="max-w-2xl">
          <span
            className="hero-v2-reveal inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold uppercase tracking-[0.18em]"
            style={{
              borderColor: "rgb(255 255 255 / 0.22)",
              background: "rgb(230 0 0 / 0.14)",
              backdropFilter: "blur(20px)",
              color: "#fff",
              animationDelay: "0ms",
            }}
          >
            <Icon className="h-4 w-4" style={{ color: accent === colors.agri ? accent : "#FF6B6B" }} aria-hidden />
            {slide.eyebrow[safeLocale]}
          </span>

          <h1
            className="hero-v2-reveal mt-5 font-display text-balance text-[2.6rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-[4.6rem]"
            style={{ fontFamily: "'Syne','Space Grotesk',sans-serif", animationDelay: `${STAGGER_MS}ms` }}
          >
            <span className="clip-line">
              {splitAccent(slide.title[safeLocale]).map((seg, i) =>
                seg.accent ? (
                  <span key={i} className="clip-accent" style={{ color: accent === colors.agri ? accent : "#FF3B3B" }}>
                    {seg.text}
                  </span>
                ) : (
                  <span key={i}>{seg.text}</span>
                )
              )}
            </span>
          </h1>

          <p
            className="hero-v2-reveal mt-5 max-w-xl text-pretty text-base leading-relaxed text-white/70 sm:text-lg"
            style={{ animationDelay: `${STAGGER_MS * 2}ms` }}
          >
            {slide.subtitle[safeLocale]}
          </p>

          {/* price block — bold headline + price + single CTA */}
          <div
            className="hero-v2-reveal mt-7 flex flex-wrap items-end gap-x-5 gap-y-2"
            style={{ animationDelay: `${STAGGER_MS * 3}ms` }}
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-white/70">
                {slide.priceLabel[safeLocale]}
              </p>
              <p
                className="tnum mt-1 font-display text-3xl font-extrabold tracking-tight sm:text-4xl"
                style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
              >
                {priceLine}
              </p>
            </div>
            <span
              className="mb-1 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                background: slide.agriAccent ? "rgb(162 197 35 / 0.16)" : "rgb(255 255 255 / 0.1)",
                border: `1px solid ${slide.agriAccent ? "rgb(162 197 35 / 0.4)" : "rgb(255 255 255 / 0.18)"}`,
                color: slide.agriAccent ? "#D9EC7A" : "#fff",
              }}
            >
              {slide.priceNote[safeLocale]}
            </span>
          </div>

          {/* single CTA — 48px target */}
          <div className="hero-v2-reveal mt-8" style={{ animationDelay: `${STAGGER_MS * 4}ms` }}>
            <a
              href={slide.ctaLink}
              className="group inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-[#E60000] px-8 py-4 text-sm font-bold uppercase tracking-[0.14em] text-white transition-all duration-300 hover:scale-[1.03] hover:bg-[#B91C1C] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              style={{ boxShadow: "0 8px 32px -8px rgb(230 0 0 / 0.55)" }}
            >
              {slide.cta[safeLocale]}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
            </a>
          </div>

          {/* stats — tabular counter */}
          <dl
            className="hero-v2-reveal mt-9 flex max-w-lg gap-7 border-t border-white/10 pt-5 sm:gap-10"
            style={{ animationDelay: `${STAGGER_MS * 5}ms` }}
          >
            {slide.stats.map((s) => (
              <div key={s.label.en}>
                <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
                  {s.label[safeLocale]}
                </dt>
                <dd className="tnum mt-1 text-lg font-bold text-white sm:text-xl">{s.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* right — product visual, vertical 800x1200 crop on mobile */}
        <div
          className="relative mx-auto w-full max-w-[560px]"
          style={
            reducedMotion
              ? undefined
              : {
                  transform: `translate(${mouse.x * MOUSE_FG}px, ${mouse.y * MOUSE_FG - scrollY * SCROLL_FACTOR_FG * 0.4}px)`,
                  transition: "transform 0.35s cubic-bezier(0.22,1,0.36,1)",
                }
          }
        >
          <div
            aria-hidden
            className="absolute left-1/2 top-1/2 h-[70%] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-3xl"
            style={{ backgroundColor: accent }}
          />
          <div className="glass-red relative overflow-hidden rounded-[1.5rem] border border-white/15 shadow-[0_32px_80px_-24px_rgb(230_0_0/0.45)]">
            {/* mobile: vertical crop 800x1200 feel → aspect 3/4 capped */}
            <div key={`img-${slide.id}`} className="hero-v2-img relative aspect-[3/4] max-h-[520px] w-full sm:aspect-[4/3] sm:max-h-none lg:aspect-[4/4.4]">
              <HeroImage src={slide.image} fallback={slide.fallbackImage} alt={slide.alt} priority={current === 0} />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#16191D]/70 via-transparent to-transparent" />
              {/* floating price chip */}
              <div className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/55 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-white backdrop-blur-md">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: accent }} />
                {slide.priceLabel[safeLocale]}
              </div>
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-2xl border border-white/15 bg-black/45 px-5 py-3.5 backdrop-blur-md">
                <span className="tnum font-display text-xl font-extrabold">{priceLine}</span>
                <span className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                  {String(current + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* controls — dots + arrows */}
      <div className="absolute inset-x-0 bottom-16 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 sm:px-6">
          <div className="flex items-center gap-2" role="tablist" aria-label="Slides">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                role="tab"
                aria-selected={i === current}
                aria-label={`${safeLocale === "sw" ? "Tangazo" : "Slide"} ${i + 1}: ${s.eyebrow[safeLocale]}`}
                onClick={() => goTo(i)}
                className="flex min-h-[48px] min-w-[48px] items-center justify-center"
              >
                <span
                  className="relative block h-[6px] overflow-hidden rounded-full transition-all duration-500"
                  style={{
                    width: i === current ? 48 : 18,
                    backgroundColor: i === current ? "#E60000" : "rgb(255 255 255 / 0.25)",
                  }}
                >
                  {i === current && !paused && !reducedMotion && (
                    <span key={`progress-${current}`} className="hero-v2-progress absolute inset-0 origin-left bg-white/70" />
                  )}
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={prev}
              aria-label={safeLocale === "sw" ? "Tangazo lililopita" : "Previous slide"}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 text-white/70 transition-all duration-300 hover:border-white hover:text-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={next}
              aria-label={safeLocale === "sw" ? "Tangazo linalofuata" : "Next slide"}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E60000] text-white transition-all duration-300 hover:scale-105 hover:bg-[#B91C1C]"
              style={{ boxShadow: "0 8px 32px -8px rgb(230 0 0 / 0.55)" }}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* trust marquee strip */}
      <div className="absolute inset-x-0 bottom-0 z-20 border-t border-white/10 bg-black/35 backdrop-blur-md">
        <div className="overflow-hidden py-3" aria-hidden={false}>
          <div className="animate-marquee flex w-max items-center gap-8 pr-8">
            {[...TRUST_ITEMS, ...TRUST_ITEMS].map((t, i) => (
              <span key={i} className="flex items-center gap-8 whitespace-nowrap text-xs font-bold uppercase tracking-[0.2em] text-white/70">
                {t}
                <span className="h-1.5 w-1.5 rounded-full bg-[#E60000]" />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* scoped motion — stagger + clip-reveal + progress */}
      <style jsx>{`
        .hero-v2-reveal {
          opacity: 0;
          animation: hero-v2-fade-up 0.7s ${EASE_CSS} forwards;
        }
        .clip-line {
          display: inline-block;
          overflow: hidden;
          padding-bottom: 0.08em;
          vertical-align: bottom;
        }
        .clip-line > span {
          display: inline-block;
          animation: hero-v2-clip 0.85s ${EASE_CSS} both;
        }
        .clip-accent {
          padding-right: 0.08em;
        }
        .hero-v2-img {
          opacity: 0;
          animation: hero-v2-scale-in 0.8s ${EASE_CSS} forwards;
          animation-delay: ${STAGGER_MS * 2}ms;
        }
        .hero-v2-progress {
          animation: hero-v2-progress ${AUTOPLAY_MS}ms linear forwards;
        }
        @keyframes hero-v2-fade-up {
          from { opacity: 0; transform: translateY(28px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes hero-v2-clip {
          from { opacity: 0; transform: translateY(110%); clip-path: inset(0 0 100% 0); }
          to { opacity: 1; transform: translateY(0); clip-path: inset(0 0 0% 0); }
        }
        @keyframes hero-v2-scale-in {
          from { opacity: 0; transform: scale(0.96) translateY(12px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes hero-v2-progress {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-v2-reveal, .hero-v2-img, .hero-v2-progress, .clip-line > span {
            opacity: 1 !important;
            animation: none !important;
            transform: none !important;
            clip-path: none !important;
          }
        }
      `}</style>
    </section>
  )
}

export { SLIDES as HERO_V2_SLIDES }
export type { HeroSlide, Locale as HeroLocale }
