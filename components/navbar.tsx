"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import Link from "next/link"
import { Menu, X, Phone, Mail, LogIn } from "lucide-react"

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Products", href: "#products" },
  { label: "Packages", href: "#packages" },
  { label: "Services", href: "#services" },
  { label: "Agri-Business", href: "#agri" },
]

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [activeSection, setActiveSection] = useState("home")

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)

      // Detect active section
      const sections = navLinks.map((l) => l.href.replace("#", ""))
      for (let i = sections.length - 1; i >= 0; i--) {
        const el = document.getElementById(sections[i])
        if (el && el.getBoundingClientRect().top <= 120) {
          setActiveSection(sections[i])
          break
        }
      }
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <>
      {/* Top bar */}
      <div className="fixed top-0 left-0 right-0 z-50 flex h-8 items-center justify-between bg-secondary/80 px-6 text-xs text-muted-foreground backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Phone className="h-3 w-3" />
              +255 655 210 316
            </span>
            <span className="hidden items-center gap-1 sm:flex">
              <Mail className="h-3 w-3" />
              support@mema.co.tz
            </span>
          </div>
          <span className="hidden sm:block">Dar es Salaam, Tanzania</span>
        </div>
      </div>

      {/* Main nav */}
      <nav
        className={`fixed top-8 left-0 right-0 z-50 transition-all duration-500 ${
          isScrolled
            ? "bg-background/90 shadow-lg shadow-background/20 backdrop-blur-xl"
            : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <Image
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/MEMA%20LOGO-GFtjxcuDxQVwf6L9kK3L4s0ot9Sp77.png"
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

          {/* Desktop nav links - Card style */}
          <div className="hidden items-center lg:flex">
            <div className="glass-card flex items-center gap-1 rounded-full px-2 py-1.5">
              {navLinks.map((link) => {
                const isActive = activeSection === link.href.replace("#", "")
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    className={`relative rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-wider transition-all duration-300 ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {link.label}
                  </a>
                )
              })}
            </div>
          </div>

          {/* CRM login + Vodacom badge */}
          <div className="hidden items-center gap-3 lg:flex">
            <Link
              href="/crm/login"
              className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-medium uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90"
            >
              <LogIn className="h-4 w-4" />
              StaffLogin
            </Link>
            <Image
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/vodacom-logo-QiUwqdFA9Ir1tG1GledDYMWvVQIRmI.png"
              alt="Vodacom Business Partner"
              width={140}
              height={42}
              className="h-10 w-auto opacity-90"
            />
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-foreground lg:hidden"
            aria-label="Toggle menu"
          >
            {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {isMobileOpen && (
          <div className="absolute top-full left-0 right-0 bg-background/95 backdrop-blur-xl lg:hidden">
            <div className="flex flex-col items-center gap-1 px-6 py-6">
              {navLinks.map((link) => {
                const isActive = activeSection === link.href.replace("#", "")
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsMobileOpen(false)}
                    className={`w-full rounded-lg px-4 py-3 text-center text-sm font-medium uppercase tracking-wider transition-all duration-300 ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    }`}
                  >
                    {link.label}
                  </a>
                )
              })}
              <Link
                href="/crm/login"
                onClick={() => setIsMobileOpen(false)}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-center text-sm font-medium uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90"
              >
                <LogIn className="h-4 w-4" />
                CRM Login
              </Link>
              <div className="mt-4 flex items-center gap-2 pt-4 border-t border-border w-full justify-center">
                <Image
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/vodacom-logo-QiUwqdFA9Ir1tG1GledDYMWvVQIRmI.png"
                  alt="Vodacom Business Partner"
                  width={120}
                  height={36}
                  className="h-8 w-auto opacity-90"
                />
                <span className="text-xs text-muted-foreground">Official Partner</span>
              </div>
            </div>
          </div>
        )}
      </nav>
    </>
  )
}
