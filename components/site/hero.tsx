"use client"
import dynamic from "next/dynamic"
import Link from "next/link"
import { ArrowUpRight, ArrowDown, Wifi, Smartphone, Sprout, ShieldCheck, Pause, Play, ArrowRight } from "lucide-react"
import { Suspense, useEffect, useRef, useState } from "react"
import { gsap } from "gsap"
import { useLang } from "@/lib/i18n"
const SignalScene = dynamic(() => import("./signal-scene"), { ssr: false })
const slides = [
  { key: "m2m", label: "M2M & Internet", icon: Wifi, kicker: "MORE SIGNAL. MORE POSSIBILITIES.", heading: ["Your world.", "Better connected."], sw: ["Dunia yako.", "Imeunganishwa zaidi."], description: "From your first business router to fibre at home. Find a connection that keeps up with your everyday.", descriptionSw: "Kutoka ruta ya biashara hadi fibre nyumbani. Pata mawasiliano yanayoendana na maisha yako.", action: "Find your connection", actionSw: "Chagua internet yako", href: "/m2m", image: "/media/router-5g.webp" },
  { key: "lipa", label: "Lipa Kwa Simu", icon: Smartphone, kicker: "SMALL BUSINESS. BIG POSSIBILITIES.", heading: ["Every payment.", "A step forward."], sw: ["Kila malipo.", "Hatua mbele."], description: "Make it easier for your customers to pay. Start accepting mobile payments with Lipa Kwa Simu and support from MEMA.", descriptionSw: "Rahisisha malipo kwa wateja wako kupitia Lipa Kwa Simu na msaada wa MEMA.", action: "Grow with Lipa", actionSw: "Kua na Lipa", href: "/lipa", image: "/media/lipa-cinematic.webp" },
  { key: "kulima", label: "M-Kulima", icon: Sprout, kicker: "ROOTED IN TANZANIA. GROWING TOGETHER.", heading: ["Stronger markets.", "Shared growth."], sw: ["Masoko imara.", "Ukuaji wa pamoja."], description: "Connecting farmers, cooperatives and buyers through commodity trading, market coordination and digital farmer payments.", descriptionSw: "Tunaunganisha wakulima, vyama na wanunuzi kwa biashara ya mazao na malipo ya kidijitali.", action: "Discover M-Kulima", actionSw: "Gundua M-Kulima", href: "/m-kulima", image: "/media/kulima-hero.webp" },
]
export default function Hero({ initial = 0, home = false }: { initial?: number; home?: boolean }) {
  const [selected, setSelected] = useState(initial)
  const [paused, setPaused] = useState(false)
  const host = useRef<HTMLElement>(null)
  const entrance = useRef<gsap.core.Timeline | null>(null)
  const item = slides[selected], sw = useLang() === "sw"
  useEffect(() => {
    // Pausing should settle the introduction, not strand text mid-transition.
    if (paused) entrance.current?.progress(1).pause()
  }, [paused])
  useEffect(() => {
    const el = host.current
    if (!el) return
    const media = gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)", () => {
      if (paused) return
      const ctx = gsap.context(() => {
        const timeline = gsap.timeline()
        entrance.current = timeline
        timeline.from(".hero-copy > .eyebrow, .hero-copy h1, .hero-copy > p, .hero-actions, .hero-reassurance", {
          y: 24, duration: .75, stagger: .065, ease: "power3.out", clearProps: "transform,opacity",
        })
        timeline.from(".scene-art", { y: 30, scale: .96, duration: 1.1, ease: "power3.out", clearProps: "transform,opacity" }, 0)
        if (el.querySelector(".scene-photograph img")) timeline.from(".scene-photograph img", { scale: 1.035, opacity: .4, duration: 1.1, ease: "power3.out", clearProps: "transform,opacity" }, 0)
        timeline.from(".stage-caption", { y: 16, duration: .8, clearProps: "transform,opacity" }, .2)
      }, el)
      return () => ctx.revert()
    })
    return () => { entrance.current = null; media.revert() }
    // Product changes get an entrance; play/resume only resumes the scene's motion.
  }, [selected])
  useEffect(() => {
    const el = host.current
    if (!el || paused) return
    const media = gsap.matchMedia()
    media.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
      const art = el.querySelector(".product-depth")
      if (!art) return
      const ctx = gsap.context(() => {}, el)
      const x = gsap.quickTo(art, "x", { duration: .8, ease: "power3.out" })
      const y = gsap.quickTo(art, "y", { duration: .8, ease: "power3.out" })
      const rotation = gsap.quickTo(art, "rotation", { duration: .8, ease: "power3.out" })
      const reset = () => { x(0); y(0); rotation(0) }
      const move = (e: PointerEvent) => {
        if (document.hidden) return
        const box = el.getBoundingClientRect()
        const px = Math.max(-.5, Math.min(.5, (e.clientX - box.left) / box.width - .5))
        const py = Math.max(-.5, Math.min(.5, (e.clientY - box.top) / box.height - .5))
        x(px * 22); y(py * 16); rotation(px * 3)
      }
      el.addEventListener("pointermove", move)
      el.addEventListener("pointerleave", reset)
      window.addEventListener("blur", reset)
      return () => {
        el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", reset)
        window.removeEventListener("blur", reset)
        x.tween.kill(); y.tween.kill(); rotation.tween.kill()
        gsap.set(art, { clearProps: "transform" }); ctx.revert()
      }
    })
    return () => media.revert()
  }, [selected, paused])
  return <section ref={host} className={`showcase-hero cinematic-hero hero-${item.key}`} data-paused={paused} data-enter>
    <div className="hero-atmosphere" aria-hidden="true"><div className="hero-light" /><div className="hero-horizon" /></div>
    {selected !== 0 && <div className="scene-photograph" aria-hidden="true"><img src={item.image} alt="" width="1600" height="1000" fetchPriority="high" /></div>}
    <div className="site-wrap scene-topline"><span>MEMA / {sw ? "TANZANIA" : "MADE FOR YOUR EVERYDAY"}</span><span className="scene-chapter">0{selected + 1} — 03</span></div>
    <div className="site-wrap hero-layout">
      <div className="hero-copy"><span className="eyebrow"><i />{item.kicker}</span><h1>{(sw ? item.sw : item.heading)[0]}<br /><em>{(sw ? item.sw : item.heading)[1]}</em></h1><p>{sw ? item.descriptionSw : item.description}</p><div className="hero-actions"><Link className="site-button" href={home ? item.href : "#enquire"}>{home ? (sw ? item.actionSw : item.action) : (sw ? "Tuma ombi" : selected === 1 ? "Register your business" : "Talk to our team")}<ArrowUpRight size={19} /></Link><Link href={home ? "/about" : selected === 0 ? "#shop" : "#how-it-works"} className="hero-secondary">{home ? (sw ? "Kuhusu MEMA" : "Meet MEMA") : (sw ? "Jifunze zaidi" : "Explore the details")}<ArrowDown size={17} /></Link></div><div className="hero-reassurance"><ShieldCheck size={17} /><span>{sw ? "Mshirika wa Vodacom Tanzania" : "Your Vodacom Tanzania partner"}</span></div></div>
      <div className={`hero-stage scene-art stage-${item.key}`}>
        {selected === 0 ? <><span className="stage-type" aria-hidden="true">5G</span><div className="signal-fallback" /><Suspense fallback={null}><SignalScene paused={paused} /></Suspense><div className="product-depth"><img className="hero-router" src={item.image} alt="Vodacom 5G home and business router" fetchPriority="high" width="580" height="580" /></div><div className="stage-spec"><Wifi size={17} /><span>4G / 5G WIRELESS</span></div></> : <div className="scene-photo-spacer" />}
        <div className="stage-caption"><span className="stage-caption-icon"><item.icon size={23} /></span><div><span>{selected === 0 ? "YOUR SPACE. CONNECTED." : selected === 1 ? "MADE FOR YOUR BUSINESS" : "GROWING TOGETHER"}</span><strong>{selected === 0 ? "Big possibilities. One connection." : selected === 1 ? "Malipo rahisi. Biashara zaidi." : "Wakulima pamoja. Kesho bora."}</strong></div><ArrowUpRight size={20} /></div>
      </div>
    </div>
    <div className="site-wrap scene-bottom"><a className="scene-scroll" href={home ? "#solutions" : "#how-it-works"}><span><ArrowDown size={17} /></span>{sw ? "Gundua zaidi" : "SCROLL TO DISCOVER"}</a><button className="motion-control" onClick={() => setPaused(!paused)} aria-pressed={paused} aria-label={paused ? "Play motion" : "Pause motion"}>{paused ? <Play size={13} /> : <Pause size={13} />}<span>{paused ? "Play motion" : "Pause motion"}</span></button></div>
    {home && <div className="showcase-dock"><div className="site-wrap showcase-selector" role="group" aria-label="Choose a solution showcase">{slides.map((slide, index) => <button key={slide.key} onClick={() => setSelected(index)} aria-pressed={selected === index}><span className="dock-icon"><slide.icon size={22} /></span><span><small>0{index + 1} / {index === 0 ? "CONNECT" : index === 1 ? "TRANSACT" : "GROW"}</small>{slide.label}<span className="dock-description">{index === 0 ? "Home. Work. Everywhere." : index === 1 ? "Every payment. More possibility." : "From our fields. To your future."}</span></span><ArrowRight size={20} /></button>)}</div></div>}
  </section>
}
