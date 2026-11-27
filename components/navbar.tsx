"use client"

import { useState, useEffect, useCallback } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Menu, X, Phone, Mail, LogIn, ShoppingCart, CircleHelp, Truck, Search, User } from "lucide-react"
import { useCart } from "@/hooks/use-cart"

const LANG_KEY = "mema_lang"
type Lang = "en" | "sw"

function getInitialLang(): Lang {
  if (typeof window === "undefined") return "en"
  try {
    const v = window.localStorage.getItem(LANG_KEY)
    return v === "sw" ? "sw" : "en"
  } catch {
    return "en"
  }
}

const navLinks = [
  { label: "Home", labelSw: "Nyumbani", href: "/", sectionId: "home" },
  { label: "Solutions", labelSw: "Suluhisho", href: "/solutions", sectionId: "solutions" },
  { label: "M2M&Internet", labelSw: "M2M na Intaneti", href: "/m2m", sectionId: "m2m" },
  { label: "Lipa", labelSw: "Lipa", href: "/lipa", sectionId: "lipa" },
  { label: "M-Kulima", labelSw: "M-Kulima", href: "/m-kulima", sectionId: "m-kulima" },
  { label: "About", labelSw: "Kuhusu", href: "/about", sectionId: "about" },
  { label: "Resources", labelSw: "Rasilimali", href: "/blog", sectionId: "resources" },
  { label: "Contact", labelSw: "Mawasiliano", href: "/contact", sectionId: "contact" },
]

function CartBadge({ lang }: { lang: Lang }) {
  // Navbar always renders inside <CartProvider> (see app/layout.tsx),
  // so the hook is called unconditionally — no try/catch around hooks.
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      aria-label={lang === "sw" ? `Kikapu (${count})` : `Cart (${count})`}
      className="relative flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background/60 text-foreground backdrop-blur-md transition-all hover:border-primary hover:text-primary"
    >
      <ShoppingCart className="h-4 w-4" />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E60000] px-1 text-[10px] font-bold text-white"
        >
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  )
}

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeSection, setActiveSection] = useState("home")
  const [lang, setLang] = useState<Lang>("en")
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    setLang(getInitialLang())
  }, [])

  const switchLang = useCallback(
    (next: Lang) => {
      setLang(next)
      try {
        window.localStorage.setItem(LANG_KEY, next)
      } catch {
        /* storage unavailable — lang still applies for session */
      }
      // Notify homepage sections listening for language change
      try {
        window.dispatchEvent(new CustomEvent("mema:lang", { detail: next }))
      } catch {
        /* ignore */
      }
    },
    []
  )

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)

      // Scroll-spy (homepage only) — kept for EN/SW + anchor sections
      if (pathname !== "/") return
      const sections = navLinks.map((l) => l.sectionId)
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i])
        if (el && el.getBoundingClientRect().top <= 120) {
          setActiveSection(sections[i])
          break
        }
      }
    }
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [pathname])

  const isLinkActive = useCallback(
    (link: { href: string; sectionId: string }) => {
      // Exact route match wins; on homepage fall back to scroll-spy section
      if (link.href === "/") return pathname === "/" && activeSection === "home"
      if (pathname === link.href) return true
      if (pathname === "/" && activeSection === link.sectionId) return true
      return false
    },
    [pathname, activeSection]
  )

  const submitSearch = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault()
      const q = searchQuery.trim()
      setIsSearchOpen(false)
      setIsMobileOpen(false)
      router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search")
    },
    [searchQuery, router]
  )

  // Glass-pill anchor fix: scroll when on /, otherwise push /#anchor
  const handleNav = useCallback(
    (e: React.MouseEvent, href: string) => {
      if (!href.startsWith("#")) return // "/" handled by Link default
      e.preventDefault()
      setIsMobileOpen(false)
      const id = href.replace("#", "")
      if (pathname === "/") {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
        setActiveSection(id)
      } else {
        router.push(`/${href}`)
      }
    },
    [pathname, router]
  )

  return (
    <>
      {/* Announcement bar — WELCOME10 + Lipa mdogo mdogo — Vodacom spec 12px */}
      <div className="fixed top-0 left-0 right-0 z-[60] flex min-h-9 items-center justify-center bg-[#E60000] px-4 py-1.5 text-center text-[12px] font-bold uppercase tracking-[0.14em] text-white">
        <span className="truncate">
          {lang === "sw"
            ? "WELCOME10 — Punguzo 10% oda ya kwanza · Lipa mdogo mdogo na M-Pesa"
            : "WELCOME10 — 10% off your first order · Lipa mdogo mdogo with M-Pesa"}
        </span>
      </div>

      {/* Top bar */}
      <div className="fixed top-9 left-0 right-0 z-50 flex h-8 items-center justify-between bg-secondary/80 px-6 text-xs text-muted-foreground backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <a href="tel:+255655210316" className="flex items-center gap-1 transition-colors hover:text-foreground">
              <Phone className="h-3 w-3" />
              +255 655 210 316
            </a>
            <a
              href="mailto:support@mema.co.tz"
              className="hidden items-center gap-1 transition-colors hover:text-foreground sm:flex"
            >
              <Mail className="h-3 w-3" />
              support@mema.co.tz
            </a>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1 md:flex">
              <Truck className="h-3 w-3" />
              {lang === "sw" ? "Usafirishaji bure Dar" : "Free delivery in Dar"}
            </span>
            <a href="/#contact" className="hidden items-center gap-1 transition-colors hover:text-foreground sm:flex">
              <CircleHelp className="h-3 w-3" />
              {lang === "sw" ? "Msaada" : "Help"}
            </a>
            <span className="hidden lg:block">Dar es Salaam, Tanzania</span>
            <Link href="/crm/login" className="flex items-center gap-1 font-semibold text-foreground opacity-100 transition-colors hover:text-[#E60000]">
              <LogIn className="h-3 w-3" />
              Staff Login
            </Link>
          </div>
        </div>
      </div>

      {/* Main nav */}
      <nav
        className={`fixed top-[68px] left-0 right-0 z-50 transition-all duration-500 ${
          isScrolled
            ? "bg-background/90 shadow-lg shadow-background/20 backdrop-blur-xl"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          {/* Logo — MEMA distinct from Vodacom Partner badge */}
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="/assets/img/mema-logo.png"
              alt="MEMA Holdings Logo"
              width={48}
              height={48}
              className="h-10 w-auto"
            />
            <div className="hidden sm:block">
              <p className="text-sm font-bold tracking-wider text-foreground uppercase">MEMA</p>
              <p className="text-[10px] tracking-widest text-muted-foreground uppercase">Holdings Limited</p>
            </div>
          </Link>

          {/* Desktop nav links — Vodacom spec: red underline active */}
          <div className="hidden items-center lg:flex">
            <div className="flex items-center gap-1 px-2 py-1.5">
              {navLinks.map((link) => {
                const isActive = isLinkActive(link)
                const label = lang === "sw" ? link.labelSw : link.label
                return (
                  <Link
                    key={link.href + link.label}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative px-3 py-2 text-xs font-medium uppercase tracking-wider transition-colors duration-300 after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[2px] after:rounded-full after:transition-all after:duration-300 ${
                      isActive
                        ? "text-foreground after:bg-[#E60000] after:opacity-100"
                        : "text-muted-foreground after:bg-[#E60000] after:opacity-0 hover:text-foreground hover:after:opacity-40"
                    }`}
                  >
                    {label}
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Search + Profile + cart + EN/SW + Get Started red pill + Staff Login + Vodacom badge */}
          <div className="hidden items-center gap-2 lg:flex">
            <div
              className="flex items-center rounded-full border border-border bg-background/60 p-0.5 backdrop-blur-md"
              role="group"
              aria-label="Language / Lugha"
            >
              {(["en", "sw"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => switchLang(l)}
                  aria-pressed={lang === l}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider transition-all ${
                    lang === l ? "bg-[#E60000] text-white" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {l === "en" ? "EN" : "SW"}
                </button>
              ))}
            </div>
            {/* Search */}
            {isSearchOpen ? (
              <form
                onSubmit={submitSearch}
                role="search"
                className="flex items-center gap-1 rounded-full border border-border bg-background/60 py-1 pl-3 pr-1 backdrop-blur-md"
              >
                <label htmlFor="mema-nav-search" className="sr-only">
                  Search MEMA
                </label>
                <input
                  id="mema-nav-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search…"
                  autoComplete="off"
                  className="w-32 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
                />
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E60000] text-white transition-opacity hover:opacity-90"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                aria-label="Open search"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background/60 text-foreground backdrop-blur-md transition-all hover:border-[#E60000] hover:text-[#E60000]"
              >
                <Search className="h-4 w-4" />
              </button>
            )}
            {/* Profile / account */}
            <Link
              href="/request-service"
              aria-label="Your account / requests"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-background/60 text-foreground backdrop-blur-md transition-all hover:border-[#E60000] hover:text-[#E60000]"
            >
              <User className="h-4 w-4" />
            </Link>
            <CartBadge lang={lang} />
            <Link
              href="/request-service"
              className="flex items-center gap-2 rounded-full bg-[#E60000] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-all hover:opacity-90"
            >
              Get Started
            </Link>
            <Link
              href="/crm/login"
              className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-medium uppercase tracking-wider text-foreground opacity-100 transition-all hover:border-[#E60000] hover:text-[#E60000]"
            >
              <LogIn className="h-4 w-4" />
              Staff Login
            </Link>
            <span className="rounded-full border-2 border-[#E60000]/60 bg-white p-0.5" title="Vodacom Tanzania Partner — MEMA distinct">
              <Image
                src="/assets/img/vodacom-logo.png"
                alt="Vodacom Business Partner"
                width={140}
                height={42}
                className="h-9 w-auto rounded-full opacity-100"
              />
            </span>
          </div>

          {/* Mobile actions + menu button — Search/Profile/cart badge kept */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              href="/search"
              aria-label="Search"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-border text-foreground"
            >
              <Search className="h-5 w-5" />
            </Link>
            <Link
              href="/request-service"
              aria-label="Your account / requests"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-border text-foreground"
            >
              <User className="h-5 w-5" />
            </Link>
            <CartBadge lang={lang} />
            <button
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-border text-foreground"
              aria-label="Toggle menu"
              aria-expanded={isMobileOpen}
            >
              {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu — Vodacom spec links + red underline active + EN/SW + cart badge */}
        {isMobileOpen && (
          <div className="absolute top-full left-0 right-0 bg-background/95 backdrop-blur-xl lg:hidden">
            <div className="flex flex-col items-center gap-1 px-6 py-6">
              <form onSubmit={submitSearch} role="search" className="mb-2 flex w-full items-center gap-2 rounded-full border border-border px-4 py-2">
                <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                <label htmlFor="mema-nav-search-m" className="sr-only">
                  Search MEMA
                </label>
                <input
                  id="mema-nav-search-m"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={lang === "sw" ? "Tafuta…" : "Search…"}
                  autoComplete="off"
                  className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
              </form>
              {navLinks.map((link) => {
                const isActive = isLinkActive(link)
                const label = lang === "sw" ? link.labelSw : link.label
                return (
                  <Link
                    key={link.href + link.label}
                    href={link.href}
                    onClick={() => setIsMobileOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative w-full rounded-lg px-4 py-3 text-center text-sm font-medium uppercase tracking-wider transition-all duration-300 after:absolute after:bottom-1 after:left-1/2 after:h-[2px] after:w-8 after:-translate-x-1/2 after:rounded-full after:bg-[#E60000] ${
                      isActive
                        ? "text-foreground after:opacity-100"
                        : "text-muted-foreground after:opacity-0 hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    {label}
                  </Link>
                )
              })}
              <div className="mt-2 flex w-full items-center justify-center gap-2">
                <div
                  className="flex items-center rounded-full border border-border p-0.5"
                  role="group"
                  aria-label="Language / Lugha"
                >
                  {(["en", "sw"] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => switchLang(l)}
                      aria-pressed={lang === l}
                      className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wider ${
                        lang === l ? "bg-[#E60000] text-white" : "text-muted-foreground"
                      }`}
                    >
                      {l === "en" ? "EN" : "SW"}
                    </button>
                  ))}
                </div>
              </div>
              <Link
                href="/request-service"
                onClick={() => setIsMobileOpen(false)}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#E60000] px-4 py-3 text-center text-sm font-bold uppercase tracking-wider text-white transition-all hover:opacity-90"
              >
                Get Started
              </Link>
              <Link
                href="/crm/login"
                onClick={() => setIsMobileOpen(false)}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-border px-4 py-3 text-center text-sm font-medium uppercase tracking-wider text-foreground opacity-100 transition-all hover:border-[#E60000] hover:text-[#E60000]"
              >
                <LogIn className="h-4 w-4" />
                Staff Login
              </Link>
              <div className="mt-4 flex items-center gap-2 pt-4 border-t border-border w-full justify-center">
                <span className="rounded-full border-2 border-[#E60000]/60 bg-white p-0.5">
                  <Image
                    src="/assets/img/vodacom-logo.png"
                    alt="Vodacom Business Partner"
                    width={120}
                    height={36}
                    className="h-8 w-auto rounded-full opacity-100"
                  />
                </span>
                <span className="text-xs text-muted-foreground">Vodacom Tanzania Partner — MEMA distinct</span>
              </div>
            </div>
          </div>
        )}
      </nav>
    </>
  )
}
