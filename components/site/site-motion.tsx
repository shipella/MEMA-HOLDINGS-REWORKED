"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import Lenis from "lenis"
import BackToTop from "./back-to-top"

/** One motion owner per public page. Content is complete before enhancement. */
export default function SiteMotion() {
  const pathname = usePathname()
  const smoothScroll = useRef<Lenis | null>(null)
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    const root = document.querySelector(".mema-site")
    if (!root) return
    const media = gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        root.querySelectorAll(".section-heading, .editorial-copy, .enquiry-layout > div:first-child").forEach(el => {
          gsap.from(el, {
            y: 24, duration: .8, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 94%", once: true },
            clearProps: "transform,opacity",
          })
        })
        root.querySelectorAll(".solution-card, .connection-card, .impact-grid article").forEach((el, i) => {
          gsap.from(el, {
            y: 28, duration: .7, delay: (i % 3) * .06, ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 98%", once: true },
            clearProps: "transform,opacity",
          })
        })
      }, root)
      return () => ctx.revert()
    })
    media.add("(hover: hover) and (pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
      // Lenis over Locomotive: preserves native document layout and anchors.
      const lenis = new Lenis({ duration: .85, smoothWheel: true, anchors: { offset: -110 } })
      smoothScroll.current = lenis
      const update = () => ScrollTrigger.update()
      const tick = (seconds: number) => { if (!document.hidden) lenis.raf(seconds * 1000) }
      lenis.on("scroll", update)
      gsap.ticker.add(tick)
      const visibility = () => document.hidden ? lenis.stop() : lenis.start()
      document.addEventListener("visibilitychange", visibility)
      return () => {
        document.removeEventListener("visibilitychange", visibility)
        gsap.ticker.remove(tick); lenis.off("scroll", update); lenis.destroy()
        smoothScroll.current = null
      }
    })
    let disposed = false
    document.fonts.ready.then(() => { if (!disposed) ScrollTrigger.refresh() })
    return () => { disposed = true; media.revert() }
  }, [pathname])
  function scrollToTop() {
    document.getElementById("site-home-link")?.focus({ preventScroll: true })
    if (smoothScroll.current) {
      smoothScroll.current.scrollTo(0, { duration: .85 })
      return
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    window.scrollTo({ top: 0, behavior: reduced ? "instant" : "smooth" })
  }

  return <BackToTop onBackToTop={scrollToTop} />
}
