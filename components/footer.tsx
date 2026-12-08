"use client"
import Link from "next/link"
import { ArrowUpRight, Mail, Phone } from "lucide-react"
import { useLang } from "@/lib/i18n"
export default function Footer() {
  const sw = useLang() === "sw"
  return <footer className="site-footer"><div className="site-wrap">
    <div className="footer-top"><div><span className="eyebrow">{sw ? "Tujenge kesho bora" : "Let’s build what’s next"}</span><h2>{sw ? <>Muunganiko mdogo.<br />Fursa nyingi.</> : <>A little connection.<br />A lot of possibility.</>}</h2></div><Link href="/contact" className="site-button light">{sw ? "Zungumza na timu ya MEMA" : "Talk to the MEMA team"}<ArrowUpRight size={18} /></Link></div>
    <div className="footer-columns"><div><img src="/media/mema-logo-white.png" alt="MEMA Holdings" width="100" height="70" className="footer-logo" /><p>{sw ? <>Mshirika wa Tanzania katika muunganiko,<br />biashara na masoko ya kilimo.</> : <>A Tanzanian partner in connectivity,<br />commerce and agricultural markets.</>}</p></div><div><h3>{sw ? "Huduma zetu" : "Our solutions"}</h3><Link href="/m2m">{sw ? "M2M na Intaneti" : "M2M & Internet"}</Link><Link href="/lipa">Lipa Kwa Simu</Link><Link href="/m-kulima">M-Kulima</Link></div><div><h3>{sw ? "Gundua MEMA" : "Explore MEMA"}</h3><Link href="/about">{sw ? "Kampuni yetu" : "Our company"}</Link><Link href="/products">{sw ? "Nunua ruta" : "Shop routers"}</Link><Link href="/crm/login">{sw ? "Eneo la wafanyakazi" : "Staff workspace"}<ArrowUpRight size={14} aria-hidden="true" /></Link><Link href="/privacy">{sw ? "Ilani ya faragha" : "Privacy notice"}</Link></div><div><h3>{sw ? "Tupate" : "Find us"}</h3><p>Victoria House, 2nd Floor, Wing B<br />New Bagamoyo Road<br />Dar es Salaam, Tanzania</p><a href="mailto:info@mema.co.tz"><Mail size={14} /> info@mema.co.tz</a><a href="tel:+255753221868"><Phone size={14} /> +255 753 221 868</a></div></div>
    <div className="footer-bottom"><span>© {new Date().getFullYear()} MEMA Holdings Ltd.</span><span>{sw ? "Mshirika huru wa Vodacom Tanzania." : "Independent Vodacom Tanzania partner."}</span><a className="footer-credit" href="https://shipella.github.io/" target="_blank" rel="noreferrer">SHIPELLA.STUDIO<ArrowUpRight size={14} aria-hidden="true" /></a></div>
  </div></footer>
}
