"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  Smartphone,
  MessagesSquare,
  Sprout,
  Package,
  Wifi,
  Leaf,
  Globe,
  TrendingUp,
  Award,
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
} from "lucide-react"
import Navbar from "@/components/navbar"
import HeroSlider from "@/components/hero-slider"
import HeroSliderV2 from "@/components/hero-slider-v2"
import Footer from "@/components/footer"
import { toast } from "sonner"
import { validateMpesaPhone } from "@/lib/store/cart"
import { ProductCard, PackageCard, FibreTierCard } from "@/components/commerce"
import { CoverageChecker } from "@/components/coverage-checker"
import { PRODUCTS, PACKAGES, FIBRE_TIERS } from "@/lib/data/products"

type Lang = "en" | "sw"
const LANG_KEY = "mema_lang"
/** Keep legacy hero as fallback — flip to false to restore v1 without a deploy. */
const USE_HERO_V2 = true

function useMemaLang(): Lang {
  const [lang, setLang] = useState<Lang>("en")
  useEffect(() => {
    try {
      const v = window.localStorage.getItem(LANG_KEY)
      if (v === "sw") setLang("sw")
    } catch {
      /* ignore */
    }
    const onLang = (e: Event) => {
      const next = (e as CustomEvent).detail
      if (next === "sw" || next === "en") setLang(next)
    }
    window.addEventListener("mema:lang", onLang)
    return () => window.removeEventListener("mema:lang", onLang)
  }, [])
  return lang
}

function useInView<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true)
      return
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          obs.disconnect()
        }
      },
      { threshold }
    )
    obs.observe(node)
    return () => obs.disconnect()
  }, [threshold])
  return { ref, visible }
}

function Counter({ to, suffix = "", duration = 1400 }: { to: number; suffix?: string; duration?: number }) {
  const { ref, visible } = useInView<HTMLSpanElement>(0.4)
  const [val, setVal] = useState(0)
  useEffect(() => {
    if (!visible) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVal(to)
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setVal(Math.round(eased * to))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [visible, to, duration])
  return (
    <span ref={ref} className="tnum">
      {val.toLocaleString("en-US")}
      {suffix}
    </span>
  )
}

const SERVICES: Array<{
  icon: typeof Smartphone
  title: { en: string; sw: string }
  subtitle: { en: string; sw: string }
  desc: { en: string; sw: string }
  features: { en: string[]; sw: string[] }
}> = [
  {
    icon: Smartphone,
    title: { en: "Lipa na M-Pesa", sw: "Lipa na M-Pesa" },
    subtitle: { en: "Till in 24 hours", sw: "Till kwa saa 24" },
    desc: {
      en: "Free Till registration for shops, salons & restaurants. QR stand included — get paid straight to your M-Pesa. Lipa mdogo mdogo available on devices over TSh 100,000.",
      sw: "Usajili bure wa Till kwa maduka na saluni. Kibao cha QR bure — pokea moja kwa moja M-Pesa. Lipa mdogo mdogo inapatikana kwa vifaa juu ya TSh 100,000.",
    },
    features: {
      en: ["Free registration", "24h Till number", "Free QR stand", "M-Pesa integration"],
      sw: ["Usajili bure", "Namba kwa 24h", "QR bure", "M-Pesa moja kwa moja"],
    },
  },
  {
    icon: MessagesSquare,
    title: { en: "M2M Solutions", sw: "M2M Solutions" },
    subtitle: { en: "SME combo bundles", sw: "Vifurushi SME" },
    desc: {
      en: "Bulk SMS, voice and data bundles plus managed M2M SIMs for fleets, trackers and routers — one portal, one bill.",
      sw: "SMS jumla, sauti na data pamoja na laini za M2M kwa magari na vifaa — portal moja, bili moja.",
    },
    features: {
      en: ["Bulk SMS 1,000", "Master Airtime", "Managed SIMs", "Custom pricing"],
      sw: ["SMS 1,000", "Airtime jumla", "SIM zinazosimamiwa", "Bei maalum"],
    },
  },
  {
    icon: Sprout,
    title: { en: "M-Kulima", sw: "M-Kulima" },
    subtitle: { en: "Agri money solution", sw: "Suluhisho la kilimo" },
    desc: {
      en: "Vodacom-powered digital finance for farmers — payments, financing and market access through EAGC partner co-ops.",
      sw: "Fedha za kidijitali kwa wakulima — malipo, mikopo na soko kupitia vyama vya EAGC.",
    },
    features: {
      en: ["Farm financing", "Digital payments", "Market access", "EAGC partners"],
      sw: ["Mikopo ya kilimo", "Malipo kidijitali", "Soko", "Washirika EAGC"],
    },
  },
  {
    icon: Package,
    title: { en: "Master Airtime", sw: "Master Airtime" },
    subtitle: { en: "Airtime distribution", sw: "Usambazaji airtime" },
    desc: {
      en: "Bulk airtime distribution with real-time reports for resellers and corporates — 90-day validity, 24/7 access.",
      sw: "Usambazaji wa airtime jumla na ripoti moja kwa moja — siku 90, saa 24.",
    },
    features: {
      en: ["Bulk distribution", "Real-time reports", "90-day validity", "24/7 access"],
      sw: ["Jumla", "Ripoti moja kwa moja", "Siku 90", "Saa 24"],
    },
  },
]

export default function Home() {
  const lang = useMemaLang()
  const fwaProducts = PRODUCTS.filter((p) => p.category === "fwa")
  const agriProducts = PRODUCTS.filter((p) => p.category === "agri")
  const [cbName, setCbName] = useState("")
  const [cbPhone, setCbPhone] = useState("")
  const [cbInterest, setCbInterest] = useState("")
  const [cbMessage, setCbMessage] = useState("")
  const [cbSending, setCbSending] = useState(false)

  async function handleCallback(e: React.FormEvent) {
    e.preventDefault()
    if (!cbName.trim() || !cbPhone.trim() || !cbInterest) {
      toast.error(lang === "sw" ? "Tafadhali jaza jina, simu na huduma" : "Please fill in name, phone and service")
      return
    }
    const phoneCheck = validateMpesaPhone(cbPhone)
    if (!phoneCheck.valid || !phoneCheck.normalized) {
      toast.error(phoneCheck.error ?? "Invalid phone number")
      return
    }
    setCbSending(true)
    try {
      const fd = new FormData()
      fd.set("name", cbName.trim())
      fd.set("phone", phoneCheck.normalized)
      fd.set("planType", cbInterest)
      fd.set("packageSelected", cbInterest)
      fd.set("location", cbMessage.trim())
      const res = await fetch("/api/leads", { method: "POST", body: fd })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error((data as { error?: string } | null)?.error ?? `Callback failed (${res.status})`)
      }
      toast.success(lang === "sw" ? "Tutakupigia hivi karibuni!" : "We will call you back soon!")
      setCbName("")
      setCbPhone("")
      setCbInterest("")
      setCbMessage("")
    } catch (err) {
      console.error("callback submit failed:", err)
      toast.error(err instanceof Error ? err.message : "Could not send — please try again")
    } finally {
      setCbSending(false)
    }
  }

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      {/* Hero — v2 red mesh slider, legacy slider kept as fallback */}
      <div className="pt-[104px]">
        {USE_HERO_V2 ? <HeroSliderV2 locale={lang} /> : <HeroSlider />}
      </div>

      {/* Products — new commerce cards via PRODUCTS */}
      <section id="products" className="relative scroll-mt-32 overflow-hidden py-24">
        <div className="bg-mesh-red pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-6">
          <div className="mb-12 max-w-2xl">
            <div className="mb-4 flex items-center gap-3">
              <Image
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/vodacom-logo-QiUwqdFA9Ir1tG1GledDYMWvVQIRmI.png"
                alt="Vodacom"
                width={140}
                height={42}
                className="h-10 w-auto"
              />
              <span className="text-xs uppercase tracking-widest text-muted-foreground">Partnership</span>
            </div>
            <h2
              className="mb-4 text-3xl font-extrabold text-foreground md:text-5xl"
              style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
            >
              FWA <span className="text-[#E60000]">Routers</span>
            </h2>
            <p className="text-lg leading-relaxed text-muted-foreground">
              {lang === "sw"
                ? "Ruta za 4G na 5G na vifurushi bila kikomo. Chagua kifaa — usafirishaji bure Dar."
                : "Fixed Wireless Access routers with unlimited plans. Pick your device — free delivery in Dar."}
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {fwaProducts.map((p, i) => (
              <ProductCard key={p.id} product={p} lang={lang} index={i} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link
              href="/products"
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border px-8 py-3 text-sm font-bold uppercase tracking-wider text-foreground transition-all hover:border-[#E60000] hover:bg-[#E60000] hover:text-white"
            >
              {lang === "sw" ? "Tazama bidhaa zote" : "View all products"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* Packages — new package cards via PACKAGES */}
      <section id="packages" className="relative scroll-mt-32 bg-secondary/30 py-24">
        <div className="relative mx-auto max-w-7xl px-6">
          <div className="mb-12 text-center">
            <p className="mb-2 text-sm uppercase tracking-widest text-[#E60000]">Unlimited Plans</p>
            <h2
              className="mb-4 text-3xl font-extrabold text-foreground md:text-5xl"
              style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
            >
              {lang === "sw" ? "Chagua " : "Choose Your "}
              <span className="text-[#E60000]">{lang === "sw" ? "Kifurushi" : "Package"}</span>
            </h2>
            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {lang === "sw"
                ? "Vifurushi bila kikomo vya kabla — kifaa bure mkataba wa miezi 24."
                : "Pre-paid unlimited plans with free device on 24-month contract. Super speed at affordable prices."}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PACKAGES.map((pkg, i) => (
              <PackageCard key={pkg.id} pkg={pkg} lang={lang} index={i} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link
              href="/packages"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#E60000] px-8 py-3 text-sm font-bold uppercase tracking-wider text-white shadow-[0_8px_32px_-8px_rgb(230_0_0/0.35)] transition-all hover:bg-[#B91C1C]"
            >
              {lang === "sw" ? "Tazama vifurushi vyote" : "Compare all packages"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* Fibre — tiers + coverage checker */}
      <section id="fibre" className="relative scroll-mt-32 overflow-hidden py-24">
        <div className="bg-mesh-red pointer-events-none absolute inset-0 opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-6">
          <div className="mb-12 max-w-2xl">
            <p className="mb-2 text-sm uppercase tracking-widest text-[#E60000]">VodaFibre · VF30 – VF200</p>
            <h2
              className="mb-4 text-3xl font-extrabold text-foreground md:text-5xl"
              style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
            >
              {lang === "sw" ? "Fibre isiyopungua " : "Fibre that never "}
              <span className="text-[#E60000]">{lang === "sw" ? "kasi" : "slows down"}</span>
            </h2>
            <p className="text-lg leading-relaxed text-muted-foreground">
              {lang === "sw"
                ? "Ruta bure + usakinishaji kila kifurushi. Angalia kama fibre inapatikana kwako."
                : "Free router + installation on every tier. Check whether fibre is live in your area."}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {FIBRE_TIERS.map((tier, i) => (
              <FibreTierCard key={tier.id} tier={tier} lang={lang} index={i} />
            ))}
          </div>
          <div className="mx-auto mt-10 max-w-2xl">
            <CoverageChecker lang={lang} />
          </div>
        </div>
      </section>

      {/* Services — 4 red cards */}
      <section id="services" className="relative scroll-mt-32 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-12">
            <p className="mb-2 text-sm uppercase tracking-widest text-[#E60000]">Vodacom Partnership</p>
            <h2
              className="mb-4 text-3xl font-extrabold text-foreground md:text-5xl"
              style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
            >
              {lang === "sw" ? "Huduma za " : "Business "}
              <span className="text-[#E60000]">{lang === "sw" ? "Biashara" : "Solutions"}</span>
            </h2>
            <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {lang === "sw"
                ? "Suluhisho za kidijitali kwa biashara Tanzania, kupitia Vodacom."
                : "Comprehensive digital solutions for businesses in Tanzania, powered by Vodacom."}
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {SERVICES.map((service) => (
              <div
                key={service.title.en}
                className="glass-card group relative rounded-2xl p-8 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_2px_6px_rgb(48_54_60/0.08),0_20px_44px_-12px_rgb(48_54_60/0.18)]"
              >
                <div className="mb-6">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#E60000]/10">
                    <service.icon className="h-6 w-6 text-[#E60000]" aria-hidden />
                  </div>
                  <h3
                    className="text-2xl font-bold text-foreground"
                    style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
                  >
                    {service.title[lang]}
                  </h3>
                  <p className="text-sm uppercase tracking-wider text-[#E60000]">{service.subtitle[lang]}</p>
                </div>
                <p className="mb-6 leading-relaxed text-muted-foreground">{service.desc[lang]}</p>
                <div className="mb-6 flex flex-wrap gap-2">
                  {service.features[lang].map((f) => (
                    <span
                      key={f}
                      className="rounded-lg bg-[#E60000]/10 px-3 py-1.5 text-xs font-semibold text-[#E60000]"
                    >
                      {f}
                    </span>
                  ))}
                </div>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[#E60000] transition-all group-hover:gap-3"
                >
                  {lang === "sw" ? "Jifunze zaidi" : "Learn More"}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </a>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link
              href="/services"
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-border px-8 py-3 text-sm font-bold uppercase tracking-wider text-foreground transition-all hover:border-[#E60000] hover:bg-[#E60000] hover:text-white"
            >
              {lang === "sw" ? "Tazama huduma zote" : "View all services"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* Agri — 6 cats, green accent only */}
      <section id="agri" className="relative scroll-mt-32 overflow-hidden bg-secondary/30 py-24">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden
          style={{
            background:
              "radial-gradient(50% 40% at 85% 10%, rgb(162 197 35 / 0.10), transparent 70%), radial-gradient(60% 50% at 10% 90%, rgb(162 197 35 / 0.07), transparent 70%)",
          }}
        />
        <div className="relative mx-auto max-w-7xl px-6">
          <div className="mb-12 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="mb-2 text-sm uppercase tracking-widest text-[#5C7A00]">MEMA Agri-Business · M-Kulima</p>
              <h2
                className="mb-4 text-3xl font-extrabold text-foreground md:text-5xl"
                style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
              >
                {lang === "sw" ? "Mazao " : "Premium "}
                <span className="text-[#5C7A00]">{lang === "sw" ? "Bora Shambani" : "Harvest"}</span>
              </h2>
              <p className="text-lg leading-relaxed text-muted-foreground">
                {lang === "sw"
                  ? "Kutoka shambani hadi mlangoni — yamepimwa, yamekaushwa na kuthibitishwa na M-Kulima."
                  : "From farm gate to your gate — graded, weighed and M-Kulima verified from EAGC partner farms."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A2C523]/40 bg-[#A2C523]/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#5C7A00]">
                <Leaf className="h-4 w-4" aria-hidden />
                {lang === "sw" ? "Tangu 2014" : "Since 2014"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A2C523]/40 bg-[#A2C523]/10 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#5C7A00]">
                {"“Healthy is Our Wealthy”"}
              </span>
            </div>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {agriProducts.map((p, i) => (
              <ProductCard key={p.id} product={p} lang={lang} index={i} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link
              href="/agri-business"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#5C7A00] px-8 py-3 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-[#425800]"
            >
              {lang === "sw" ? "Tazama kilimo chote" : "Explore agri-business"}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* About — stats counters */}
      <section id="about" className="relative scroll-mt-32 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-col items-center gap-12 lg:flex-row">
            <div className="flex-1">
              <p className="mb-2 text-sm uppercase tracking-widest text-[#E60000]">About Us</p>
              <h2
                className="mb-6 text-3xl font-extrabold text-foreground md:text-5xl"
                style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
              >
                MEMA <span className="text-[#E60000]">Holdings</span> Limited
              </h2>
              <p className="mb-4 text-xl font-medium text-muted-foreground">
                {lang === "sw" ? "Kampuni ya bidhaa nyingi Tanzania" : "A Multi-Product Company Based in Tanzania"}
              </p>
              <p className="mb-6 leading-relaxed text-muted-foreground">
                {lang === "sw"
                  ? "MEMA inafanya kazi sekta mbili: Mawasiliano (kwa ushirikiano na Vodacom Tanzania) na Kilimo (biashara ya mazao moja kwa moja)."
                  : "MEMA Holdings Limited operates across two major sectors: Telecommunications (through our strategic partnership with Vodacom Tanzania) and Agri-Business (direct commodity trading)."}
              </p>
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="glass-card-red flex flex-1 items-center gap-3 rounded-xl p-4">
                  <Wifi className="h-8 w-8 text-[#E60000]" aria-hidden />
                  <div>
                    <p className="font-bold text-foreground">Vodacom Partnership</p>
                    <p className="text-xs text-muted-foreground">FWA, Lipa, M2M, M-Kulima</p>
                  </div>
                </div>
                <div className="glass-card flex flex-1 items-center gap-3 rounded-xl border-[#A2C523]/30 p-4">
                  <Leaf className="h-8 w-8 text-[#5C7A00]" aria-hidden />
                  <div>
                    <p className="font-bold text-foreground">MEMA Agri-Business</p>
                    <p className="text-xs text-muted-foreground">Grains, Spices, Beans, 4Cs</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="w-full max-w-md flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div className="glass-card-red rounded-2xl p-6 text-center">
                  <p
                    className="text-4xl font-extrabold text-[#E60000]"
                    style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
                  >
                    <Counter to={350} suffix="" />
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">Mbps max 5G</p>
                </div>
                <div className="glass-card rounded-2xl border-[#A2C523]/30 p-6 text-center">
                  <p
                    className="text-4xl font-extrabold text-[#5C7A00]"
                    style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
                  >
                    <Counter to={6} suffix="" />
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">Agri categories</p>
                </div>
                <div className="glass-card rounded-2xl p-6 text-center">
                  <p
                    className="text-4xl font-extrabold text-foreground"
                    style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
                  >
                    <Counter to={11} suffix="+" />
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">Years since 2014</p>
                </div>
                <div className="glass-card-red rounded-2xl p-6 text-center">
                  <p
                    className="text-4xl font-extrabold text-[#E60000]"
                    style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
                  >
                    <Counter to={24} suffix="/7" />
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">Support & Till in 24h</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-center gap-6 rounded-2xl border border-border bg-background/60 px-6 py-4">
                <Image
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/MEMA%20LOGO-GFtjxcuDxQVwf6L9kK3L4s0ot9Sp77.png"
                  alt="MEMA Holdings Logo"
                  width={80}
                  height={80}
                  className="h-12 w-auto"
                />
                <div className="h-8 w-px bg-border" aria-hidden />
                <Image
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/vodacom-logo-QiUwqdFA9Ir1tG1GledDYMWvVQIRmI.png"
                  alt="Vodacom Business"
                  width={120}
                  height={36}
                  className="h-8 w-auto"
                />
              </div>
            </div>
          </div>
          <div className="mt-12 grid gap-6 text-center sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: TrendingUp, t: "Super Fast Speed", d: "Up to 350 Mbps on 5G, 200 Mbps on fibre" },
              { icon: Award, t: "Affordable Pricing", d: "Value for money on plans and devices" },
              { icon: Globe, t: "Reliable Service", d: "Vodacom nationwide network backbone" },
              { icon: Clock, t: "24/7 Support", d: "Always ready for tech or billing help" },
            ].map((r) => (
              <div key={r.t} className="glass-card rounded-2xl p-8">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-[#E60000]/10">
                  <r.icon className="h-7 w-7 text-[#E60000]" aria-hidden />
                </div>
                <h4 className="mb-2 text-lg font-bold text-foreground">{r.t}</h4>
                <p className="text-sm leading-relaxed text-muted-foreground">{r.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact — callback + info@mema.co.tz + phone */}
      <section id="contact" className="relative scroll-mt-32 bg-secondary/30 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-12 text-center">
            <p className="mb-2 text-sm uppercase tracking-widest text-[#E60000]">Get in Touch</p>
            <h2
              className="mb-4 text-3xl font-extrabold text-foreground md:text-5xl"
              style={{ fontFamily: "'Syne','Space Grotesk',sans-serif" }}
            >
              {lang === "sw" ? "Tutakupigia " : "Let Us "}
              <span className="text-[#E60000]">{lang === "sw" ? "Simu" : "Call You"}</span>
              {lang === "sw" ? "" : " Back"}
            </h2>
            <p className="mx-auto max-w-2xl text-lg leading-relaxed text-muted-foreground">
              {lang === "sw"
                ? "Acha mawasiliano yako — tutakupigia hivi karibuni."
                : "Leave your details and we will get in touch as soon as possible."}
            </p>
          </div>
          <div className="grid gap-8 lg:grid-cols-5">
            <div className="space-y-4 lg:col-span-2">
              <div className="glass-card rounded-2xl p-6">
                <h3 className="mb-6 text-lg font-bold text-foreground">Contact Information</h3>
                <div className="space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#E60000]/10">
                      <Phone className="h-5 w-5 text-[#E60000]" aria-hidden />
                    </div>
                    <div>
                      <p className="mb-1 text-sm text-muted-foreground">Phone</p>
                      <a href="tel:+255655210316" className="font-medium text-foreground hover:text-[#E60000]">
                        +255 655 210 316
                      </a>
                      <p className="font-medium text-foreground">+255 759 210 314</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#E60000]/10">
                      <Mail className="h-5 w-5 text-[#E60000]" aria-hidden />
                    </div>
                    <div>
                      <p className="mb-1 text-sm text-muted-foreground">Email</p>
                      <a href="mailto:info@mema.co.tz" className="font-medium text-foreground hover:text-[#E60000]">
                        info@mema.co.tz
                      </a>
                      <br />
                      <a
                        href="mailto:support@mema.co.tz"
                        className="font-medium text-foreground hover:text-[#E60000]"
                      >
                        support@mema.co.tz
                      </a>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#E60000]/10">
                      <MapPin className="h-5 w-5 text-[#E60000]" aria-hidden />
                    </div>
                    <div>
                      <p className="mb-1 text-sm text-muted-foreground">Address</p>
                      <p className="font-medium text-foreground">Victoria House, 2nd Fl Wing B</p>
                      <p className="text-sm text-muted-foreground">New Bagamoyo Rd, Dar es Salaam</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#E60000]/10">
                      <Clock className="h-5 w-5 text-[#E60000]" aria-hidden />
                    </div>
                    <div>
                      <p className="mb-1 text-sm text-muted-foreground">Business Hours</p>
                      <p className="font-medium text-foreground">Mon - Fri: 8:00 AM - 4:00 PM</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-3">
              <div className="glass-card rounded-2xl p-8">
                <h3 className="mb-6 text-lg font-bold text-foreground">
                  {lang === "sw" ? "Omba kupigiwa" : "Request a Callback"}
                </h3>
                <form className="space-y-5" onSubmit={handleCallback}>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="cb-name" className="mb-2 block text-sm font-medium text-muted-foreground">
                        Full Name
                      </label>
                      <input
                        id="cb-name"
                        type="text"
                        placeholder="Your full name"
                        value={cbName}
                        onChange={(e) => setCbName(e.target.value)}
                        required
                        className="w-full rounded-lg bg-secondary px-4 py-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-[#E60000]/50"
                      />
                    </div>
                    <div>
                      <label htmlFor="cb-phone" className="mb-2 block text-sm font-medium text-muted-foreground">
                        Phone Number
                      </label>
                      <input
                        id="cb-phone"
                        type="tel"
                        placeholder="+255 XXX XXX XXX"
                        value={cbPhone}
                        onChange={(e) => setCbPhone(e.target.value)}
                        required
                        className="w-full rounded-lg bg-secondary px-4 py-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-[#E60000]/50"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cb-interest" className="mb-2 block text-sm font-medium text-muted-foreground">
                      I am interested in
                    </label>
                    <select
                      id="cb-interest"
                      className="w-full rounded-lg bg-secondary px-4 py-3 text-sm text-foreground outline-none transition-all focus:ring-2 focus:ring-[#E60000]/50"
                      value={cbInterest}
                      onChange={(e) => setCbInterest(e.target.value)}
                      required
                    >
                      <option value="" disabled>
                        Select a service
                      </option>
                      <option value="fibre">VodaFibre — check coverage</option>
                      <option value="fwa">FWA - 4G/5G Router & Plans</option>
                      <option value="lipa">Lipa na M-Pesa — free Till</option>
                      <option value="m2m">M2M Solutions — SME Combo</option>
                      <option value="mkulima">M-Kulima — Agri Finance</option>
                      <option value="agri">Agri-Business — Commodities</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="cb-message" className="mb-2 block text-sm font-medium text-muted-foreground">
                      Message
                    </label>
                    <textarea
                      id="cb-message"
                      rows={4}
                      placeholder="Tell us about your needs..."
                      value={cbMessage}
                      onChange={(e) => setCbMessage(e.target.value)}
                      className="w-full resize-none rounded-lg bg-secondary px-4 py-3 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-[#E60000]/50"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={cbSending}
                    className="flex h-12 min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#E60000] py-4 text-sm font-bold uppercase tracking-wider text-white transition-all hover:bg-[#B91C1C] disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" aria-hidden />
                    {cbSending ? (lang === "sw" ? "Inatuma…" : "Sending…") : lang === "sw" ? "Nipigie" : "Call Me Back"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
