"use client"
import Link from "next/link"
import { useState } from "react"
import { ArrowUpRight, Plus, Minus, Trash2, ShoppingBag, CheckCircle2 } from "lucide-react"
import { SiteShell } from "@/components/site/pages"
import { useCart } from "@/hooks/use-cart"
import { useLang } from "@/lib/i18n"
import { formatTZS } from "@/lib/data/products"
import { validateMpesaPhone } from "@/lib/store/cart"
export default function Cart() {
  const { items,hydrated,setQty,remove,subtotalTZS,totalTZS,discountTZS,promoCode,applyPromoCode }=useCart()
  const sw = useLang() === "sw"
  const [promo,setPromo]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false)
  const [result,setResult]=useState<{orderId:string;whatsappLink:string;message:string}|null>(null)
  const monthly=items.filter(l=>l.product.billingPeriod==="month").reduce((s,l)=>s+l.product.priceTZS*l.qty,0)
  const nameOf = (p: typeof items[number]["product"]) => sw ? p.name.sw : p.name.en
  return <SiteShell><section className="bag-section"><div className="site-wrap"><span className="eyebrow">{sw ? "HATUA MOJA KARIBU NA KUUNGANISHWA" : "ONE STEP CLOSER TO CONNECTED"}</span><h1>{sw ? "Kikapu chako cha manunuzi." : "Your shopping bag."}</h1>
    {!hydrated?<p>{sw ? "Inapakia kikapu chako…" : "Loading your bag…"}</p>:!items.length?<div className="empty-bag"><ShoppingBag size={42}/><h2>{sw ? "Muunganiko wako unaosubiri." : "Your next connection is waiting."}</h2><p>{sw ? "Tafuta kifaa au mpango wa kila mwezi kwa nyumba au biashara yako." : "Find a device or monthly plan for your home or business."}</p><Link href="/products" className="site-button">{sw ? "Angalia vifaa" : "Explore devices"}<ArrowUpRight size={18}/></Link><Link href="/packages" className="text-link">{sw ? "Angalia vifurushi" : "View plans"}<ArrowUpRight size={18}/></Link></div>:
    <div className="bag-layout"><div><div className="bag-items">{items.map(({product:p,qty})=><article key={p.id}>
      <img src={p.image} alt={nameOf(p)} width="160" height="160"/><div><h2>{nameOf(p)}</h2><p>{formatTZS(p.priceTZS)}{p.billingPeriod==="month"?(sw?" / mwezi":" / month"):(sw?" kila moja · malipo ya mara moja":" each · one-time")}</p><div className="quantity-control"><button aria-label={sw ? `Punguza idadi ya ${nameOf(p)}` : `Decrease ${p.name.en} quantity`} disabled={qty<=1||!!result} onClick={()=>setQty(p.id,qty-1)}><Minus size={15}/></button><output>{qty}</output><button aria-label={sw ? `Ongeza idadi ya ${nameOf(p)}` : `Increase ${p.name.en} quantity`} disabled={qty>=99||!!result} onClick={()=>setQty(p.id,qty+1)}><Plus size={15}/></button></div></div><div><strong>{formatTZS(p.priceTZS*qty)}</strong><button aria-label={sw ? `Ondoa ${nameOf(p)}` : `Remove ${p.name.en}`} disabled={!!result} className="icon-button" onClick={()=>remove(p.id)}><Trash2 size={17}/></button></div>
    </article>)}</div><Link href="/products" className="text-link">{sw ? "Endelea kutazama" : "Keep exploring"}<ArrowUpRight size={18}/></Link></div>
    <aside className="bag-summary"><h2>{sw ? "Muhtasari wa oda" : "Order summary"}</h2><div className="summary-row"><span>{sw ? "Vifaa · malipo ya mara moja" : "Devices · one-time"}</span><strong>{formatTZS(subtotalTZS-monthly)}</strong></div><div className="summary-row"><span>{sw ? "Vipakiti · mwezi wa kwanza" : "Plans · first month"}</span><strong>{formatTZS(monthly)}</strong></div>
      {discountTZS>0&&<div className="summary-row"><span>{sw ? "Punguzo" : "Discount"} · {promoCode}</span><strong>−{formatTZS(discountTZS)}</strong></div>}<div className="summary-row"><span>{sw ? "Uwasilishaji" : "Delivery"}</span><span>{sw ? "Huthibitishwa na MEMA" : "Confirmed by MEMA"}</span></div>
      {!result&&<form className="promo-form" onSubmit={e=>{e.preventDefault();setError(applyPromoCode(promo)?"":(sw ? "Nambari hiyo ya punguzo si sahihi." : "That promo code is not valid."))}}><label htmlFor="bag-promo">{sw ? "Nambari ya punguzo" : "Promo code"}</label><div><input id="bag-promo" value={promo} onChange={e=>setPromo(e.target.value)} maxLength={30}/><button type="submit">{sw ? "Tumia" : "Apply"}</button></div></form>}
      <div className="summary-row summary-total"><span>{sw ? "Makadirio ya jumla ya awali" : "Estimated initial total"}</span><strong>{formatTZS(totalTZS)}</strong></div>
      {monthly>0&&<p className="catalogue-note">{sw ? "Vipakiti vina bei kwa kila mwezi. Ombi hili linajumuisha mwezi wa kwanza pekee; hakuna malipo ya mara kwa mara au uhalilishaji wa kiotomatiki unaosanidiwa." : "Plans are priced per month. This enquiry includes the first month only; no recurring payment or automatic renewal is set up."}</p>}
      {result?<div className="order-success" role="status"><CheckCircle2 size={29}/><h3>{sw ? "Tumepokea ombi lako." : "We’ve saved your enquiry."}</h3><strong>{result.orderId}</strong><p>{result.message}</p><a href={result.whatsappLink} target="_blank" rel="noreferrer" className="site-button">{sw ? "Endelea kwenye WhatsApp" : "Continue on WhatsApp"}<ArrowUpRight size={18}/></a></div>:
      <form className="order-form" method="post" action="/api/orders" onSubmit={async e=>{
        e.preventDefault();setError("");const form=Object.fromEntries(new FormData(e.currentTarget))
        if(!validateMpesaPhone(String(form.phone)).valid){setError(sw ? "Weka namba sahihi ya simu ya Tanzania." : "Enter a valid Tanzanian mobile number.");return}
        setBusy(true)
        try{const res=await fetch("/api/orders",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,items:items.map(l=>({id:l.product.id,qty:l.qty})),promo:promoCode})}),json=await res.json();if(!res.ok)throw new Error(json.error);setResult(json)}catch(err){setError(err instanceof Error?err.message:(sw ? "Imeshindwa kuhifadhi. Tafadhali mpigie MEMA simu." : "Could not save. Please call MEMA."))}finally{setBusy(false)}
      }}><label>{sw ? "Jina lako" : "Your name"}<input name="customerName" required autoComplete="name" maxLength={120}/></label><label>{sw ? "Namba ya simu" : "Mobile number"}<input name="phone" type="tel" required autoComplete="tel" maxLength={30}/></label><label>{sw ? "Barua pepe (hiari)" : "Email (optional)"}<input name="customerEmail" type="email" autoComplete="email" maxLength={190}/></label><button className="site-button" disabled={busy}>{busy?(sw ? "Inatuma…" : "Sending…"):(sw ? "Tuma ombi la oda" : "Send order enquiry")}<ArrowUpRight size={18}/></button><p>{sw ? "Hakuna malipo ya mtandaoni yanayochukuliwa. Bei za sasa za katalogi na upatikanaji huhakikiwa tena unapotuma. MEMA huthibitisha upatikanaji na mipango ya malipo." : "No online payment is taken. Current catalogue prices and availability are rechecked on submission. MEMA confirms coverage and payment arrangements."}</p></form>}
      {error&&<p role="alert" className="form-error">{error}</p>}
    </aside></div>}
  </div></section></SiteShell>
}
