"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu,X,ShoppingBag,LogIn,ArrowUpRight,Home } from "lucide-react"
import { useEffect,useLayoutEffect,useRef,useState } from "react"
import { useCart } from "@/hooks/use-cart"
import { setLang,useLang } from "@/lib/i18n"
import GlassSurface from "@/components/ui/glass-surface"
let pendingPath: string | undefined

function TzFlag(){
  return <svg width="18" height="12" viewBox="0 0 24 16" aria-hidden="true" focusable="false" style={{borderRadius:2,flexShrink:0}}>
    <defs><clipPath id="tz-flag-clip"><rect width="24" height="16" rx="2" /></clipPath></defs>
    <g clipPath="url(#tz-flag-clip)">
      <rect width="24" height="16" fill="#1EB53A" />
      <polygon points="0,16 24,16 24,0" fill="#00A3DD" />
      <line x1="0" y1="16" x2="24" y2="0" stroke="#FCD116" strokeWidth="5.6" />
      <line x1="0" y1="16" x2="24" y2="0" stroke="#000000" strokeWidth="3.3" />
    </g>
    <rect width="24" height="16" rx="2" fill="none" stroke="#00000026" />
  </svg>
}

export default function Navbar(){
  const pathname=usePathname(),[open,setOpen]=useState(false),trigger=useRef<HTMLButtonElement>(null)
  const lang=useLang(),{count,hydrated}=useCart()
  useEffect(()=>{setOpen(false)},[pathname])
  useLayoutEffect(() => {
    if (pendingPath !== pathname) return
    pendingPath = undefined
    window.scrollTo({ top: 0, left: 0, behavior: "instant" })
  }, [pathname])
  const goToTop = (href: string) => {
    setOpen(false)
    if (pathname === href) {
      pendingPath = undefined
      window.scrollTo({ top: 0, left: 0, behavior: "instant" })
    } else pendingPath = href
  }
  useEffect(()=>{if(!open)return;const close=(e:KeyboardEvent)=>{if(e.key==="Escape"){setOpen(false);trigger.current?.focus()}};document.addEventListener("keydown",close);return()=>document.removeEventListener("keydown",close)},[open])
  const sw=lang==="sw"
  const links=[["/",sw?"Nyumbani":"Home"],["/m2m",sw?"Intaneti":"Internet"],["/products",sw?"Vifaa":"Devices"],["/packages",sw?"Vifurushi":"Plans"],["/lipa","Lipa Kwa Simu"],["/m-kulima","M-Kulima"],["/about",sw?"Kuhusu MEMA":"Company"]]
  return <header className="site-header partner-header"><div className="partner-header-row">
    <Link href="/" onNavigate={() => goToTop("/")} id="site-home-link" className="partner-mema" aria-label="MEMA Holdings home"><img src="/media/mema-logo-transparent.png" alt="MEMA" width="86" height="64"/></Link>
    <GlassSurface className="navigation-glass" borderRadius={40} backgroundOpacity={.45}>
      <nav className="desktop-nav" aria-label="Main navigation">{links.map(([href,label])=><Link key={href} href={href} onNavigate={() => goToTop(href)} aria-current={pathname===href?"page":undefined}>{label}</Link>)}</nav>
      <div className="nav-actions">
        <Link href="/" onNavigate={() => goToTop("/")} className="icon-button dock-home" aria-label="Home"><Home size={17} /></Link>
        <button className="language-switch" aria-label={lang === "en" ? "EN: Switch to Kiswahili" : "SW: Switch to English"} onClick={() => setLang(lang === "en" ? "sw" : "en")}><TzFlag />{lang.toUpperCase()}</button>
        <Link href="/cart" onNavigate={() => goToTop("/cart")} className="icon-button" aria-label={sw ? `Kikapu cha manunuzi, bidhaa ${hydrated ? count : 0}` : `Shopping bag, ${hydrated ? count : 0} items`}><ShoppingBag size={18} />{hydrated && count > 0 && <b>{count}</b>}</Link>
        <Link href="/crm/login" className="dock-login"><LogIn size={15} /><span>{sw ? "Ingia CRM" : "CRM Login"}</span></Link>
        <button ref={trigger} className="icon-button mobile-menu-button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-navigation" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
    </GlassSurface>
    <span className="partner-vodacom" aria-label="Vodacom Tanzania partner"><img src="/media/vodacom-partner.webp" alt="Vodacom" width="58" height="58"/><small>BUSINESS PARTNER</small></span>
    </div>{open&&<nav id="mobile-navigation" className="mobile-navigation" aria-label="Mobile navigation">{links.map(([href,label])=><Link key={href} href={href} onNavigate={() => goToTop(href)}>{label}<ArrowUpRight size={17}/></Link>)}<Link href="/crm/login">{sw ? "Ingia CRM" : "CRM Login"}<LogIn size={17}/></Link><Link href="/contact" onNavigate={() => goToTop("/contact")}>{sw ? "Wasiliana na MEMA" : "Contact MEMA"}<ArrowUpRight size={17}/></Link></nav>}
  </header>
}
