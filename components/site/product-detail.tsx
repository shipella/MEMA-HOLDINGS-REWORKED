"use client"
import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowUpRight, Minus, Plus, Check, Wifi, Signal, CalendarClock, PackageCheck } from "lucide-react"
import { SiteShell } from "./pages"
import { useCart } from "@/hooks/use-cart"
import { useLang } from "@/lib/i18n"
import { formatTZS } from "@/lib/data/products"
import type { CatalogueProduct } from "@/lib/commerce/contracts"
import { availabilityLabel, getAvailability } from "@/lib/commerce/availability"
export default function ProductDetail({ product: p }: { product: CatalogueProduct }) {
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior }) }, [p.slug])
  const [qty, setQty] = useState(1)
  const { add } = useCart()
  const sw = useLang() === "sw"
  const isPlan = p.kind === "PLAN"
  const availability = getAvailability(p)
  const available = availability === "AVAILABLE"
  const label = availabilityLabel(availability, sw)
  const productName = sw ? p.name.sw : p.name.en
  const decreaseLabel = sw ? "Punguza idadi" : "Decrease quantity"
  const increaseLabel = sw ? "Ongeza idadi" : "Increase quantity"
  const quantityLabel = sw ? "Idadi" : "Quantity"
  const facts: [string, string][] = [
    [sw ? "Aina" : "Type", isPlan ? (sw ? "Mpango wa intaneti wa kila mwezi" : "Monthly internet plan") : (sw ? "Kifaa pekee" : "Device only")],
    [sw ? "Mtandao" : "Network", p.network || "—"],
    ...(p.speedMbps ? [[sw ? "Kasi" : "Speed", `${p.speedMbps} Mbps`] as [string, string]] : [] as [string, string][]),
    [sw ? "Bili" : "Billing", p.billingPeriod === "month" ? (sw ? "Kwa kila mwezi (mwezi wa kwanza kwenye kikapu)" : "Per month (first month in cart)") : (sw ? "Malipo ya mara moja" : "One-time payment")],
    [sw ? "Upatikanaji" : "Availability", available && p.stock != null ? (sw ? `Inapatikana (${p.stock} zimebaki)` : `In stock (${p.stock} available)`) : label],
  ]
  return <SiteShell><section className="product-detail"><div className="site-wrap">
    <nav aria-label="Breadcrumb" className="breadcrumbs"><Link href="/">{sw ? "Nyumbani" : "Home"}</Link> / <Link href="/products">{sw ? "Vifaa" : "Devices"}</Link> / {productName}</nav>
    <div className="product-detail-grid">
      <div className="detail-photo"><img src={p.image} alt={productName} width="900" height="900" fetchPriority="high" /></div>
      <div className="detail-copy">
        <span className="eyebrow">{sw ? "MUUNGANIKO WA VODACOM" : "VODACOM CONNECTIVITY"}</span>
        {available && p.slug === "vodacom-nb216-lite-4g-cpe-router" && <span className="top-seller-chip">{sw ? "Kinauzwa zaidi" : "Top Seller"}</span>}
        <h1>{productName}</h1>
        <p>{p.description || (sw ? "Muunganiko mpya kwa ajili ya kila siku yako. Pata mwongozo wa kusanidi kutoka timu ya MEMA." : "A new connection for your everyday. Get setup guidance from the MEMA team.")}</p>
        <strong className="detail-price">{formatTZS(p.priceTZS)}{p.billingPeriod === "month" ? (sw ? " / mwezi" : " / month") : ""}</strong>
        <p className="detail-availability">{available ? (sw ? "Inapatikana kuagiza — uthibitisho wa mwisho utafanywa na timu yetu" : "Available to order — subject to final confirmation") : label}</p>
        <dl className="detail-facts">
          {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        {p.specs?.length > 0 && <><h2 className="detail-subhead">{isPlan ? (sw ? "Vipengele vya mpango" : "Plan features") : (sw ? "Vipengele na sifa" : "Features & specifications")}</h2><ul className="check-list">{p.specs.map(s => <li key={s}><Check />{s}</li>)}</ul></>}
        <div className="detail-perks">
          <span><Wifi size={16} />{isPlan ? (sw ? "Upatikanaji huthibitishwa kwa anwani yako" : "Coverage confirmed for your address") : (sw ? "Inafanya kazi na vipakiti vya Vodacom 4G/5G" : "Works with Vodacom 4G/5G plans")}</span>
          <span><Signal size={16} />{isPlan ? (sw ? "Hakuna uhalilishaji wa kiotomatiki unaotozwa hapa" : "No automatic renewal charged here") : (sw ? "Mwongozo wa kusanidi kutoka MEMA" : "Setup guidance from MEMA")}</span>
          <span><PackageCheck size={16} />{sw ? "Uwasilishaji huthibitishwa tunapokupigia simu" : "Delivery confirmed when we call you"}</span>
          <span><CalendarClock size={16} />{sw ? "Bei ya mwisho na stock huhakikiwa unapotuma oda" : "Final price & stock checked at order submission"}</span>
        </div>
        {available && <div className="quantity-control"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label={decreaseLabel} disabled={qty === 1}><Minus size={18} /></button><output aria-label={quantityLabel}>{qty}</output><button onClick={() => setQty(Math.min(99, qty + 1))} aria-label={increaseLabel} disabled={qty === 99}><Plus size={18} /></button></div>}
        <button className="site-button" disabled={!available} onClick={() => add(p, qty)}>{available ? (sw ? "Ongeza kwenye kikapu" : "Add to cart") : label}</button>
        <Link href="/cart" className="text-link">{sw ? "Angalia kikapu chako" : "View your cart"}<ArrowUpRight size={18} /></Link>
        <p className="catalogue-note">{sw ? "Upatikanaji na bei za sasa huhakikiwa unapotuma oda. Vipakiti vya intaneti ni tofauti isipokuwa imeelezwa vinginevyo. " : "Availability and current pricing are checked at order submission. Internet plans are separate unless specified. "}{isPlan ? (sw ? "Hii inaongeza mwezi wa kwanza pekee — hakuna malipo ya mara kwa mara yanayosanidiwa." : "This adds the first month only — no recurring payment is set up.") : ""}</p>
        <Link href="/products" className="text-link detail-back">{sw ? "Rudi kwenye vifaa vyote" : "Back to all devices"}<ArrowUpRight size={18} /></Link>
      </div>
    </div>
  </div></section></SiteShell>
}
