"use client"
import Link from "next/link"
import { useEffect, useRef } from "react"
import { gsap } from "gsap"
import { ArrowUpRight, ArrowDown, Wifi } from "lucide-react"
import { useLang } from "@/lib/i18n"

export default function HomeShowcase() {
  const root = useRef<HTMLElement>(null), sw = useLang() === "sw"
  useEffect(() => {
    const media = gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        gsap.from(".billboard-word", { y: 28, duration: .9, stagger: .1, ease: "power3.out", clearProps: "transform" })
        gsap.from(".billboard-router", { y: 35, rotation: 4, scale: .96, duration: 1.2, ease: "power3.out", clearProps: "transform" })
      }, root)
      return () => ctx.revert()
    })
    // 3D mouse parallax: device tilts toward the cursor, type drifts against it.
    media.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const el = root.current
      if (!el) return
      const wrap = el.querySelector(".billboard-router-wrap")
      const wordEls = gsap.utils.toArray<HTMLElement>(".billboard-word", el)
      if (!wrap) return
      const ctx = gsap.context(() => {}, el)
      const rx = gsap.quickTo(wrap, "rotationX", { duration: .7, ease: "power3.out" })
      const ry = gsap.quickTo(wrap, "rotationY", { duration: .7, ease: "power3.out" })
      const tx = gsap.quickTo(wrap, "x", { duration: .9, ease: "power3.out" })
      const ty = gsap.quickTo(wrap, "y", { duration: .9, ease: "power3.out" })
      // Move each headline line individually (never their shared parent), so the
      // depth sandwich survives: back line (z0) < router (z2) < front line (z3).
      const wxs = wordEls.map(w => gsap.quickTo(w, "x", { duration: 1, ease: "power3.out" }))
      const wys = wordEls.map(w => gsap.quickTo(w, "y", { duration: 1, ease: "power3.out" }))
      const reset = () => { rx(0); ry(0); tx(0); ty(0); wxs.forEach(f => f(0)); wys.forEach(f => f(0)) }
      const move = (e: PointerEvent) => {
        if (document.hidden) return
        const box = el.getBoundingClientRect()
        const px = Math.max(-.5, Math.min(.5, (e.clientX - box.left) / box.width - .5))
        const py = Math.max(-.5, Math.min(.5, (e.clientY - box.top) / box.height - .5))
        ry(px * 14); rx(-py * 10); tx(px * 18); ty(py * 12)
        wxs.forEach(f => f(-px * 12)); wys.forEach(f => f(-py * 8))
      }
      el.addEventListener("pointermove", move)
      el.addEventListener("pointerleave", reset)
      window.addEventListener("blur", reset)
      return () => {
        el.removeEventListener("pointermove", move)
        el.removeEventListener("pointerleave", reset)
        window.removeEventListener("blur", reset)
        rx.tween?.kill(); ry.tween?.kill(); tx.tween?.kill(); ty.tween?.kill(); wxs.forEach(f => f.tween?.kill()); wys.forEach(f => f.tween?.kill())
        gsap.set([wrap, ...wordEls], { clearProps: "transform" })
        ctx.revert()
      }
    })
    return () => media.revert()
  }, [])
  return <section ref={root} className="home-billboard" data-testid="home-showcase">
    <div className="billboard-frame">
      <div className="billboard-intro"><span className="eyebrow">MEMA × VODACOM TANZANIA</span><p>{sw ? "Mawasiliano yanayoendana na maisha yako." : "Built around the way you live."}</p></div>
      <h1 className="billboard-words" aria-label={sw ? "Dunia yako. Imeunganishwa zaidi." : "Your world. Better connected."}><span className="billboard-word billboard-word-back">{sw ? "DUNIA YAKO." : "YOUR WORLD."}</span><span className="billboard-word billboard-word-front">{sw ? "PAMOJA." : "CONNECTED."}</span></h1>
      <div className="billboard-router-wrap"><img className="billboard-router" src="/media/x25-showcase.webp" alt="Hi-Vodacom X25 Max 5G router — hero showcase, not a product offered for sale" width="800" height="1000" fetchPriority="high" /></div>
      <div className="billboard-actions"><Link className="site-button" href="/products">{sw ? "Angalia vifaa" : "Explore devices"}<ArrowUpRight size={20} /></Link><Link href="/packages" className="billboard-plan-link">{sw ? "Angalia vifurushi" : "View plans"}<ArrowUpRight size={16} /></Link></div>
      <div className="billboard-caption"><span><Wifi size={22} /></span><div><small>5G ROUTER SHOWCASE</small><strong>Hi-Vodacom X25 Max</strong><p>Connectivity. Reimagined.</p></div></div>
      <a className="billboard-discover" href="#solutions"><ArrowDown size={17} />{sw ? "Gundua MEMA" : "Discover MEMA"}</a><span className="billboard-edition">CONNECTED IN TANZANIA / EST. 2011</span>
    </div>
  </section>
}
