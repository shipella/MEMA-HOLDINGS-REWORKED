"use client"
import Link from "next/link"
import { useState } from "react"
import { ArrowUpRight, ShoppingCart, Search } from "lucide-react"
import { formatTZS } from "@/lib/data/products"
import { useCart } from "@/hooks/use-cart"
import { useLang } from "@/lib/i18n"
import { useCatalogue, CatalogueStatus } from "./catalogue-provider"
import { availabilityLabel, getAvailability } from "@/lib/commerce/availability"
export default function Catalogue({ full=false }: { full?:boolean }) {
  const [filter,setFilter]=useState("All"),[query,setQuery]=useState("")
  const {add}=useCart(),sw=useLang()==="sw",{products,loading,error}=useCatalogue()
  const isTopSeller=(p:typeof products[number])=>p.slug==="vodacom-nb216-lite-4g-cpe-router"
  const devices=products.filter(p=>p.kind==="DEVICE").filter(p=>(filter==="All"||p.network===filter)&&p.name.en.toLowerCase().includes(query.toLowerCase())).sort((a,b)=>(isTopSeller(b)?1:0)-(isTopSeller(a)?1:0)).slice(0,full?undefined:4)
  return <section className="catalogue-section" id="shop"><div className="site-wrap"><div className="section-heading"><div><span className="eyebrow">{sw?"VIFAA VYA KILA SIKU":"DEVICES FOR YOUR EVERYDAY"}</span><h2>{sw?"Pata ruta inayokufaa.":"Small device. Big possibilities."}</h2><p>{sw?"Chagua kifaa chako. Ongeza mpango wa intaneti kwenye kikapu hicho hicho.":"Choose your device. Add an internet plan separately, in the same cart."}</p></div>{!full&&<Link href="/products" className="text-link">{sw?"Angalia vifaa vyote":"Shop all devices"}<ArrowUpRight size={18}/></Link>}</div>
    <CatalogueStatus/><div className="catalogue-toolbar"><div className="filter-pills" aria-label={sw?"Chuja kwa mtandao wa ruta":"Router network filter"}>{["All","4G","5G"].map(f=><button key={f} aria-pressed={f===filter} onClick={()=>setFilter(f)}>{f==="All"?(sw?"Ruta zote":"All routers"):sw?`Ruta za ${f}`:`${f} routers`}</button>)}</div><label className="search-field"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={sw?"Tafuta kifaa":"Find a device"} aria-label={sw?"Tafuta ruta":"Search routers"}/></label></div>
    <div className="product-grid">{devices.map(p=>{
      const status = getAvailability(p)
      const available = status === "AVAILABLE"
      const action = available ? (sw ? "Ongeza kwenye kikapu" : "Add to cart") : availabilityLabel(status, sw)
      const topSeller = available && isTopSeller(p)
      return <article className="shop-card" key={p.id}>
      <Link href={`/products/${p.slug}`} className="product-image"><span className={topSeller?"product-badge top-seller-badge":"product-badge"}>{topSeller?(sw?"KINAUZWA ZAIDI":"TOP SELLER"):available?(sw?"KIFAA PEKEE":"DEVICE ONLY"):availabilityLabel(status, sw)}</span><img src={p.image} alt={sw?p.name.sw:p.name.en} loading="lazy" width="400" height="340"/></Link>
      <div className="product-info"><span className="product-category">VODACOM · {p.network}</span><Link href={`/products/${p.slug}`}><h3>{sw?p.name.sw:p.name.en}</h3></Link><p>{p.description}</p><div className="product-price-row"><strong>{formatTZS(p.priceTZS)}</strong></div>
        <div className="product-actions"><button className="site-button cart-button" disabled={!available} onClick={()=>add(p)} aria-label={`${action} — ${sw?p.name.sw:p.name.en}`}><ShoppingCart size={16}/>{action}</button><Link href={`/products/${p.slug}`} className="details-link">{sw?"Maelezo zaidi":"View details"}<ArrowUpRight size={15}/></Link></div>
      </div></article>
    })}</div>
    {!loading&&!error&&!devices.length&&<p>{sw?"Hakuna vifaa vinavyofanana. Futa utafutaji au chagua mtandao mwingine.":"No devices match. Clear the search or choose another network."}</p>}<p className="catalogue-note">{sw?"Bei za vifaa ni malipo ya mara moja. Upatikanaji wa mwisho unahakikiwa dhidi ya katalogi ya sasa unapotuma oda.":"Device prices are one-time amounts. Final availability is checked against the current catalogue when you submit an order."}</p>
  </div></section>
}
export function InternetPlans({fibre=false}:{fibre?:boolean}){
  const [network,setNetwork]=useState("4G")
  const {products,loading,error}=useCatalogue(),{add}=useCart(),sw=useLang()==="sw"
  const plans=products.filter(p=>p.kind==="PLAN"&&(fibre?p.network==="FIBRE":p.network===network)).sort((a,b)=>a.speedMbps-b.speedMbps)
  return <section className={`plans-section ${fibre?"fibre-plans":""}`} id={fibre?"fibre":"plans"}><div className="site-wrap"><div className="section-heading"><div><span className="eyebrow">{fibre?"VODAFIBRE · FTTH":sw?"4G / 5G · VIPAKITI VYA MWEZI":"4G / 5G · MONTHLY PLANS"}</span><h2>{fibre?(sw?"Kasi zaidi.\nNyumbani kabisa.":"A faster feeling.\nRight at home."):(sw?"Kasi yako.\nMpango wako wa mwezi.":"Your speed.\nYour monthly plan.")}</h2><p>{sw?"Ongeza mpango kwenye kikapu chako pamoja na kifaa au bila kifaa. Upatikanaji na uanzishaji huthibitishwa na timu yetu. Hakuna malipo ya kiotomatiki ya kila mwezi yanayotozwa hapa.":"Add a plan to your cart with or without a device. Coverage and activation are confirmed by our team. No automatic renewal is charged here."}</p></div>{!fibre&&<div className="filter-pills">{["4G","5G"].map(n=><button key={n} aria-pressed={n===network} onClick={()=>setNetwork(n)}>{n}</button>)}</div>}</div>
    <CatalogueStatus/><div className="plan-grid">{plans.map((p,i)=>{
      const status = getAvailability(p)
      const available = status === "AVAILABLE"
      const action = available ? (sw ? "Ongeza kwenye kikapu" : "Add to cart") : availabilityLabel(status, sw)
      return <article className={`plan-card ${i===1?"featured-plan":""}`} key={p.id}>
      <span className="eyebrow">{p.network} · {sw?"KILA MWEZI":"MONTHLY"}</span><h3>{p.speedMbps}<small>Mbps</small></h3><p>{sw?p.name.sw:p.name.en}</p><strong>{formatTZS(p.priceTZS)}<small>{sw?" / mwezi":" / month"}</small></strong><ul>{p.specs.map(s=><li key={s}>✓ {s}</li>)}</ul>
      <button className="site-button" disabled={!available} onClick={()=>add(p)} aria-label={`${action} — ${sw?p.name.sw:p.name.en}`}><ShoppingCart size={16}/>{action}</button>
      <Link href={`/products/${p.slug}`} className="details-link plan-details">{sw?"Maelezo zaidi":"View details"}<ArrowUpRight size={15}/></Link>
    </article>
    })}</div>{!loading&&!error&&!plans.length&&<p>{sw?"Hakuna vipakiti vilivyochapishwa vinavyopatikana kwa mtandao huu kwa sasa.":"No published plans are currently available for this network."}</p>}
  </div></section>
}
