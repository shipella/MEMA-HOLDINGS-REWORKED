"use client"
import Link from "next/link"
import { Fragment, useCallback, useEffect, useRef, useState } from "react"
import { Plus, RefreshCw, Package, FileText, ArrowUpRight } from "lucide-react"
import { formatTZS } from "@/lib/data/products"
import { invoiceTotals, type CatalogueProduct } from "@/lib/commerce/contracts"
import { availabilityLabel, getAvailability, type AvailabilityOverride } from "@/lib/commerce/availability"

async function request(url: string, method="GET", data?: unknown) {
  if(url==="/api/crm/orders"&&method==="PATCH"&&data&&typeof data==="object"&&"status" in data&&data.status==="CANCELLED") {
    if(!window.confirm("Cancel this order? Reserved device stock will be restored. A cancelled order cannot be reopened.")) return null
  }
  const res=await fetch(url,{method,cache:"no-store",...(data instanceof FormData?{body:data}:data?{headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}:{})})
  const result=await res.json()
  if(!res.ok)throw new Error(result.error||"The action could not be confirmed.")
  if(method!=="GET")window.dispatchEvent(new Event("crm:refresh-notices"))
  return result
}
function useRecords(endpoint: string) {
  const [data,setData]=useState<Record<string,any>>({}),[busy,setBusy]=useState(true),[error,setError]=useState("")
  const load=useCallback(async()=>{setBusy(true);setError("");try{setData(await request(endpoint))}catch(e){setError(e instanceof Error?e.message:"Connection unavailable")}finally{setBusy(false)}},[endpoint])
  useEffect(()=>{void load()},[load])
  return {data,busy,error,load}
}
function Heading({title,description,children}:{title:string;description:string;children?:React.ReactNode}) {
  return <div className="crm-page-heading"><div><span className="crm-overline">MEMA COMMERCE</span><h1>{title}</h1><p>{description}</p></div><div className="crm-header-actions">{children}</div></div>
}
function Feedback({error,busy,empty,load}:{error:string;busy:boolean;empty:boolean;load:()=>void}) {
  if(error)return <div className="crm-error" role="alert">{error} <button onClick={load}>Retry</button></div>
  if(busy)return <p role="status" className="commerce-empty">Loading securely from MySQL…</p>
  return empty?<div className="crm-empty"><Package/><h3>No records yet.</h3><p>Only actual database records appear here.</p></div>:null
}
const blankProduct:CatalogueProduct={id:"",slug:"",name:{en:"",sw:""},description:"",category:"fwa",kind:"DEVICE",billingPeriod:"once",priceTZS:0,image:"/media/mema-logo-transparent.png",specs:[],network:"4G",speedMbps:0,stock:null,inStock:true,published:false}
export function CatalogueAdmin() {
  const {data,busy,error,load}=useRecords("/api/crm/catalogue")
  const [edit,setEdit]=useState<CatalogueProduct|null>(null),[saving,setSaving]=useState(false),[message,setMessage]=useState(""),[formError,setFormError]=useState("")
  const formRef=useRef<HTMLFormElement>(null)
  const products:CatalogueProduct[]=data.products||[]
  useEffect(()=>{if(edit)formRef.current?.querySelector("input")?.focus()},[edit?.id])
  return <div className="crm-page"><Heading title="Catalogue" description="Manage devices and monthly plans. Published changes are read by the public website."><button className="crm-button secondary" disabled={busy} onClick={load}><RefreshCw size={15}/>Refresh</button><button className="crm-button" onClick={()=>{setEdit({...blankProduct});setFormError("")}}><Plus size={16}/>Add product / plan</button></Heading>
    {message&&<p className="crm-success" role="status">{message}</p>}
    {edit&&<form key={edit.id || "new"} ref={formRef} className="crm-form crm-panel" onSubmit={async e=>{
      e.preventDefault();setSaving(true);setFormError("")
      const fd=new FormData(e.currentTarget),kind=String(fd.get("kind")) as "DEVICE"|"PLAN"
      let image=edit.image
      try {
        const file=fd.get("imageFile")
        if(file instanceof File&&file.size){const upload=new FormData();upload.set("image",file);image=(await request("/api/crm/media","POST",upload)).url}
        const availabilityOverride = (fd.get("availabilityOverride") || null) as AvailabilityOverride | null
        const product={...(edit.id?{id:edit.id}:{}),slug:String(fd.get("slug")),name:{en:String(fd.get("nameEn")),sw:String(fd.get("nameSw"))},description:String(fd.get("description")),category:kind==="PLAN"&&fd.get("network")==="FIBRE"?"fibre":"fwa",kind,billingPeriod:kind==="PLAN"?"month":"once",priceTZS:Number(fd.get("price")),image,specs:String(fd.get("specs")).split("\n").map(s=>s.trim()).filter(Boolean),network:String(fd.get("network")),speedMbps:Number(fd.get("speedMbps")),stock:String(fd.get("stock")).trim()===""?null:Number(fd.get("stock")),inStock:availabilityOverride===null,availabilityOverride,published:fd.get("published")==="on"}
        await request("/api/crm/catalogue",edit.id?"PATCH":"POST",product)
        setEdit(null);setMessage("Catalogue saved. Refresh the public page to see the change.");await load()
      }catch(e){setFormError(e instanceof Error?e.message:"Save failed")}finally{setSaving(false)}
    }}>
      <div className="panel-heading"><h2>{edit.id?"Edit catalogue entry":"New catalogue entry"}</h2></div><div className="crm-form-grid">
        <label>English name<input name="nameEn" defaultValue={edit.name.en} required minLength={2} maxLength={180}/></label>
        <label>Kiswahili name (optional)<input name="nameSw" defaultValue={edit.name.sw} maxLength={180}/></label>
        <label>URL slug<input name="slug" defaultValue={edit.slug} required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={140}/></label>
        <label>Type<select name="kind" defaultValue={edit.kind}><option value="DEVICE">Device · one-time price</option><option value="PLAN">Plan · monthly price</option></select></label>
        <label>Price (whole TSh)<input name="price" type="number" min="0" max="1000000000" step="1" required defaultValue={edit.priceTZS}/></label>
        <label>Network<select name="network" defaultValue={edit.network}>{["4G","5G","FIBRE","OTHER"].map(n=><option key={n}>{n}</option>)}</select></label>
        <label>Speed (Mbps, 0 if not specified)<input name="speedMbps" type="number" min="0" max="10000" defaultValue={edit.speedMbps}/></label>
        <label>Device stock (blank = not quantity tracked)<input name="stock" type="number" min="0" max="1000000" defaultValue={edit.stock??""}/></label>
        <label className="commerce-wide">Description<textarea name="description" defaultValue={edit.description} maxLength={6000} rows={4}/></label>
        <label className="commerce-wide">Specifications / features (one per line)<textarea name="specs" defaultValue={edit.specs.join("\n")} rows={4}/></label>
        <label>Replace image (JPEG/PNG, up to 5 MB)<input type="file" name="imageFile" accept="image/jpeg,image/png"/></label>
        <div className="commerce-image-preview"><img src={edit.image} alt="Current catalogue image" width="100" height="90"/><span>Current image</span></div>
        <label>Sales availability
          <select name="availabilityOverride" aria-describedby="catalogue-availability-hint" defaultValue={edit.availabilityOverride ?? ""}>
            <option value="">Available to order</option>
            <option value="OUT_OF_STOCK">Out of stock</option>
            <option value="UNAVAILABLE">Unavailable</option>
          </select>
          <span id="catalogue-availability-hint" className="catalogue-availability-hint">Published items stay visible. Tracked stock at zero also blocks sales.</span>
        </label>
        <label className="commerce-check"><input type="checkbox" name="published" defaultChecked={edit.published}/>Published on website</label>
      </div>{formError&&<p className="crm-error" role="alert">{formError}</p>}<div className="crm-form-actions"><button className="crm-button" disabled={saving}>{saving?"Saving…":"Save catalogue entry"}</button><button type="button" className="crm-button secondary" disabled={saving} onClick={()=>setEdit(null)}>Cancel</button></div>
    </form>}
    <section className="crm-panel"><Feedback {...{error,busy,load}} empty={!products.length}/>{!error&&!busy&&products.length>0&&<><div className="crm-table-scroll"><table className="crm-table"><thead><tr><th>Entry</th><th>Type</th><th>Price</th><th>Availability</th><th>Stock</th><th>Website</th><th>Action</th></tr></thead><tbody>{products.map(p=><tr key={p.id}><td><div className="commerce-product-cell"><img src={p.image} alt="" width="45" height="45"/><strong>{p.name.en}</strong></div></td><td>{p.kind}</td><td>{formatTZS(p.priceTZS)}{p.billingPeriod==="month"?" / month":""}</td><td>{availabilityLabel(getAvailability(p))}</td><td>{p.stock??"Not tracked"}</td><td><span style={{display:"inline-block",whiteSpace:"nowrap",padding:"4px 9px",borderRadius:6,fontWeight:600,background:p.published?"#dcfce7":"#fef3c7",color:p.published?"#166534":"#854d0e"}}>{p.published?"Published":"Not published"}</span></td><td><button className="crm-button secondary" onClick={()=>{setEdit(p);setFormError("");window.scrollTo({top:0,behavior:"smooth"})}}>Edit</button>{" "}
      <button className="crm-button secondary" style={{color:"#ae1723"}} disabled={saving} onClick={async()=>{
        if(!confirm("Delete "+p.name.en+" from the catalogue and website? This cannot be undone."))return
        setSaving(true)
        try{await request("/api/crm/catalogue","DELETE",{id:p.id});if(edit?.id===p.id)setEdit(null);setMessage("Catalogue entry deleted.");await load()}
        catch(e){alert(e instanceof Error?e.message:"Deletion failed.")}
        finally{setSaving(false)}
      }}>Delete</button></td></tr>)}</tbody></table></div><p className="commerce-footnote">Showing up to 500 entries. X25 Max is hero artwork, not a catalogue entry.</p></>}</section>
  </div>
}
type Order={id:number;orderNumber:string;customerName:string;customerPhone:string;customerEmail:string;totalAmount:string;status:string;items:{id:number;productName:string;quantity:number;price:string}[];salesInvoice:{id:string;number:string}|null}
const transitions:Record<string,string[]>={PENDING:["CONFIRMED","CANCELLED"],CONFIRMED:["PROCESSING","CANCELLED"],PROCESSING:["COMPLETED","CANCELLED"],COMPLETED:[],CANCELLED:[]}
export function OrdersAdmin(){
  const {data,busy,error,load}=useRecords("/api/crm/orders"),[actionError,setError]=useState(""),[working,setWorking]=useState<number|null>(null)
  const orders:Order[]=data.orders||[]
  return <div className="crm-page"><Heading title="Orders" description="Pending enquiries are not paid sales. Confirming reserves tracked device stock."><button className="crm-button secondary" onClick={load} disabled={busy}><RefreshCw size={15}/>Refresh</button><Link href="/crm/sales-invoices" className="crm-button">Commercial invoices<ArrowUpRight size={15}/></Link></Heading>{actionError&&<p className="crm-error" role="alert">{actionError}</p>}
    <section className="crm-panel"><Feedback {...{error,busy,load}} empty={!orders.length}/>{!error&&!busy&&orders.map(order=><details key={order.id} className="commerce-order"><summary><strong>{order.orderNumber}</strong><span>{order.customerName}</span><span>{formatTZS(Number(order.totalAmount))}</span><b className="commerce-status" data-order-status={order.status}>{order.status}</b></summary><div className="commerce-order-details"><p>{order.customerPhone} · {order.customerEmail||"No email"}</p><ul>{order.items.map(i=><li key={i.id}>{i.quantity} × {i.productName}  {formatTZS(Number(i.price))} each</li>)}</ul><div className="crm-form-actions">{(transitions[order.status]||[]).map(status=><button key={status} disabled={working===order.id} className="crm-button secondary" onClick={async()=>{setWorking(order.id);setError("");try{await request("/api/crm/orders","PATCH",{id:order.id,status});await load()}catch(e){setError(e instanceof Error?e.message:"Update failed")}finally{setWorking(null)}}}>{status==="CANCELLED"?"Cancel order":`Mark ${status.toLowerCase()}`}</button>)}{order.salesInvoice?<Link className="crm-button" href="/crm/sales-invoices">View {order.salesInvoice.number}</Link>:order.status!=="CANCELLED"&&<Link className="crm-button" href={`/crm/sales-invoices?order=${order.id}`}><FileText size={15}/>Create invoice</Link>}</div></div></details>)}{orders.length>0&&<p className="commerce-footnote">Latest 200 orders. Cancelled and completed orders cannot be reopened.</p>}</section>
  </div>
}
type CommercialInvoice={id:string;number:string;customerName:string;customerPhone:string;customerEmail?:string;customerAddress?:string;issuer?:Record<string,string>;subtotal?:string;discount?:string;due?:string;notes?:string;total:string;paid:string;status:string;createdAt:string;lines:{description:string;rate:number;quantity:number}[];payments:{id:string;amount:string;reference:string;method:string}[]}
function InvoicePreview({invoice}:{invoice:CommercialInvoice}){
  const money2=(v:unknown)=>`TSh${Number(v||0).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}`
  const balance=Number(invoice.total)-Number(invoice.paid)
  const date=new Date(invoice.createdAt).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})
  return <section className="commercial-invoice-preview" aria-label={`Invoice preview ${invoice.number}`}>
    <header className="invoice-doc-head">
      <div className="invoice-doc-brand"><img src="/media/vodacom-partner.webp" alt="Vodacom" width="54" height="54"/><div><strong className="invoice-issuer-name">{invoice.issuer?.name||"MEMA Holdings Ltd"}</strong><p>{invoice.issuer?.address}</p><p>{invoice.issuer?.phone}</p><p>{invoice.issuer?.email}</p></div></div>
      <div className="invoice-doc-meta"><h2>INVOICE</h2><dl><div><dt>Invoice #:</dt><dd>{invoice.number}</dd></div><div><dt>DATE:</dt><dd>{date}</dd></div><div><dt>DUE:</dt><dd>{invoice.due||"On receipt"}</dd></div></dl><div className="invoice-balance-box"><span>BALANCE DUE</span><strong>{money2(balance)}</strong></div></div>
    </header>
    <div className="invoice-bill-to"><span>BILL TO</span><h3>{invoice.customerName}</h3><p>{invoice.customerAddress}</p><p>{invoice.customerPhone}{invoice.customerEmail?` · ${invoice.customerEmail}`:""}</p></div>
    <div className="crm-table-scroll"><table className="crm-table invoice-doc-table"><thead><tr><th>Description</th><th className="num">Rate</th><th className="num">Qty</th><th className="num">Amount</th></tr></thead><tbody>{invoice.lines.map((line,i)=><tr key={i}><td>{line.description}</td><td className="num">{money2(line.rate)}</td><td className="num">{line.quantity}</td><td className="num">{money2(line.rate*line.quantity)}</td></tr>)}</tbody></table></div>
    <div className="invoice-doc-totals">
      {Number(invoice.discount||0)>0&&<div className="invoice-total-row"><span>Discount</span><strong>−{money2(invoice.discount)}</strong></div>}
      {Number(invoice.paid||0)>0&&<div className="invoice-total-row"><span>Recorded payments</span><strong>{money2(invoice.paid)}</strong></div>}
      <div className="invoice-total-row total"><span>TOTAL</span><strong>{money2(invoice.total)}</strong></div>
      <div className="invoice-balance-box wide"><span>BALANCE DUE</span><strong>{money2(balance)}</strong></div>
    </div>
    {(invoice.issuer?.bank||invoice.issuer?.mobile)&&<div className="invoice-pay-box">{invoice.issuer?.bank&&<div><h4>Via Bank</h4><p>{invoice.issuer.bank}</p></div>}{invoice.issuer?.mobile&&<div><h4>Via Mobile Payment</h4><p>{invoice.issuer.mobile}</p></div>}</div>}
    {invoice.notes&&<p className="invoice-doc-notes">{invoice.notes}</p>}
    <small className="invoice-doc-note">Thank you for choosing MEMA. This invoice is not a fiscal EFD receipt.</small>
    <div className="invoice-foot-band"><img src="/media/invoice-foot.webp" alt="" width="900" height="117" /></div>
  </section>
}
export function InvoicesAdmin(){
  const {data,busy,error,load}=useRecords("/api/crm/sales-invoices")
  const [show,setShow]=useState(false),[order,setOrder]=useState(""),[saving,setSaving]=useState(false),[actionError,setError]=useState(""),[message,setMessage]=useState("")
  const [lines,setLines]=useState([{description:"",quantity:1,rate:0}]),[discount,setDiscount]=useState(0)
  useEffect(()=>{const id=new URLSearchParams(location.search).get("order");if(id){setOrder(id);setShow(true)}},[])
  const invoices:CommercialInvoice[]=data.invoices||[]
  let preview="Add a line description to calculate totals."
  try{preview=`Total: ${formatTZS(invoiceTotals(lines,discount).total)}`}catch{}
  return <div className="crm-page"><Heading title="Commercial invoices" description="MEMA-branded invoices with saved line-item snapshots. Separate from legacy survey invoices."><button className="crm-button secondary" onClick={load} disabled={busy}><RefreshCw size={15}/>Refresh</button><button className="crm-button" onClick={()=>{setOrder("");setShow(!show)}}><Plus size={15}/>New invoice</button></Heading>
    {message&&<p role="status" className="crm-success">{message}</p>}{actionError&&<p className="crm-error" role="alert">{actionError}</p>}
    {show&&<form className="crm-form crm-panel" onSubmit={async e=>{
      e.preventDefault();setSaving(true);setError("")
      const f=Object.fromEntries(new FormData(e.currentTarget))
      try{await request("/api/crm/sales-invoices","POST",{...(order?{orderId:Number(order)}:{}),customerName:f.customerName||"",customerPhone:f.customerPhone||"",customerEmail:f.customerEmail||"",customerAddress:f.customerAddress||"",lines:order?[]:lines,discount,issuer:{name:f.issuerName,address:f.issuerAddress,phone:f.issuerPhone,email:f.issuerEmail,bank:f.bank,mobile:f.mobile},due:f.due,notes:f.notes});setShow(false);setMessage("Invoice saved. Download its PDF below.");await load()}catch(e){setError(e instanceof Error?e.message:"Invoice failed")}finally{setSaving(false)}
    }}>
      <h2>{order?`Invoice for order #${order}`:"Create a standalone invoice"}</h2><p>Check issuer and payment details before issuing. No sample customer accounts are prefilled.</p>
      <div className="crm-form-grid">
        {!order&&<><label>Customer name<input name="customerName" required maxLength={190}/></label><label>Customer phone<input name="customerPhone" required maxLength={40}/></label><label>Customer email (optional)<input name="customerEmail" type="email" maxLength={190}/></label><label>Customer address<input name="customerAddress" maxLength={1000}/></label></>}
        <label>Issuer name<input name="issuerName" defaultValue="MEMA Holdings Ltd" required maxLength={150}/></label><label>Issuer address<textarea name="issuerAddress" defaultValue="Victoria House, 2nd floor Wing B, New Bagamoyo Road, Dar es Salaam" maxLength={500}/></label><label>Issuer phone<input name="issuerPhone" defaultValue="+255 759 011 980" maxLength={40}/></label><label>Issuer email<input name="issuerEmail" type="email" defaultValue="info@mema.co.tz"/></label>
        <label>Bank payment instructions (optional)<textarea name="bank" maxLength={1000}/></label><label>Mobile payment instructions (optional)<textarea name="mobile" maxLength={1000}/></label><label>Payment due<input name="due" defaultValue="On receipt" required maxLength={100}/></label><label>Notes<textarea name="notes" maxLength={3000}/></label>
      </div>
      {!order&&<><div className="invoice-editor-lines">{lines.map((line,i)=><div key={i}><label>Description<input required value={line.description} maxLength={1000} onChange={e=>setLines(ls=>ls.map((l,n)=>n===i?{...l,description:e.target.value}:l))}/></label><label>Qty<input type="number" min="1" max="10000" required value={line.quantity} onChange={e=>setLines(ls=>ls.map((l,n)=>n===i?{...l,quantity:Number(e.target.value)}:l))}/></label><label>Rate (TSh)<input type="number" min="0" max="1000000000" required value={line.rate} onChange={e=>setLines(ls=>ls.map((l,n)=>n===i?{...l,rate:Number(e.target.value)}:l))}/></label><button type="button" className="crm-button secondary" disabled={lines.length===1} onClick={()=>setLines(ls=>ls.filter((_,n)=>n!==i))} aria-label={`Remove invoice line ${i+1}`}>Remove</button></div>)}</div><button type="button" className="crm-button secondary" disabled={lines.length>=50} onClick={()=>setLines(ls=>[...ls,{description:"",quantity:1,rate:0}])}>Add line</button><label>Discount (TSh)<input type="number" min="0" max="1000000000" value={discount} onChange={e=>setDiscount(Number(e.target.value))}/></label><p aria-live="polite">{preview}</p></>}
      {order&&<p>Customer, lines and discount will be copied from the saved order, not browser-entered amounts.</p>}
      <div className="crm-form-actions"><button className="crm-button" disabled={saving}>{saving?"Issuing&":"Issue & save invoice"}</button><button type="button" disabled={saving} className="crm-button secondary" onClick={()=>setShow(false)}>Cancel</button></div>
    </form>}
    <section className="crm-panel"><Feedback {...{error,busy,load}} empty={!invoices.length}/>{!error&&!busy&&invoices.map(invoice=><details className="commerce-order" key={invoice.id}><summary><strong>{invoice.number}</strong><span>{invoice.customerName}</span><span>{formatTZS(Number(invoice.total))}</span><b className="commerce-status">{invoice.status}</b></summary><div className="commerce-order-details"><ul>{invoice.lines.map((l,i)=><li key={i}>{l.quantity} × {l.description}  {formatTZS(l.rate*l.quantity)}</li>)}</ul><p>Recorded: {formatTZS(Number(invoice.paid))} · Balance: {formatTZS(Number(invoice.total)-Number(invoice.paid))}</p><a href={`/api/crm/sales-invoices/${invoice.id}/pdf`} className="crm-button secondary">Download PDF</a>
      {Number(invoice.paid)<Number(invoice.total)&&<form className="crm-form payment-form" onSubmit={async e=>{e.preventDefault();const form=e.currentTarget,f=Object.fromEntries(new FormData(form));setSaving(true);setError("");try{await request("/api/crm/sales","POST",{invoiceId:invoice.id,amount:Number(f.amount),method:f.method,reference:f.reference});form.reset();setMessage("Payment recorded. No online charge was initiated.");await load()}catch(e){setError(e instanceof Error?e.message:"Payment failed")}finally{setSaving(false)}}}><h3>Record an already received payment</h3><div className="crm-form-grid"><label>Amount received (whole TSh)<input name="amount" type="number" min="1" max={Number(invoice.total)-Number(invoice.paid)} required/></label><label>Method<select name="method">{["CASH","BANK","MPESA","OTHER"].map(m=><option key={m}>{m}</option>)}</select></label><label>Payment reference<input name="reference" maxLength={150} required/></label></div><button className="crm-button" disabled={saving}>{saving?"Recording&":"Record received payment"}</button></form>}
      <InvoicePreview invoice={invoice}/>{invoice.payments.length>0&&<ul>{invoice.payments.map(p=><li key={p.id}>{p.method} · {p.reference} · {formatTZS(Number(p.amount))}</li>)}</ul>}
    </div></details>)}{invoices.length>0&&<p className="commerce-footnote">Latest 200 invoices. These invoices are not fiscal EFD receipts.</p>}</section>
  </div>
}
export function SalesAdmin(){
  const [page,setPage]=useState(1)
  const [expanded,setExpanded]=useState("")
  const {data,busy,error,load}=useRecords(`/api/crm/sales?page=${page}`)
  const rows: {reference:string;customer:string;product:string;phone:string;details:string;status:string;createdAt:string;processor:string}[]=data.requests||[]
  return <div className="crm-page">
    <Heading title="Recorded sales" description="Customer requests include website submissions. Only recorded payments count towards revenue.">
      <Link href="/crm/sales-invoices" className="crm-button">Invoices & payments</Link>
    </Heading>
    <Feedback {...{error,busy,load}} empty={false}/>
    {!error&&!busy&&<>
      <section className="crm-panel">
        <div className="commerce-sales-total"><h2>Customer requests</h2><button className="crm-button secondary" onClick={load}>Refresh</button></div>
        <div className="crm-table-scroll"><table className="crm-table">
          <thead><tr><th>Date</th><th>Customer</th><th>Product</th><th>Status</th><th>Processed by</th><th>Details</th></tr></thead>
          <tbody>{rows.map(r=><Fragment key={r.reference}>
            <tr><td>{new Date(r.createdAt).toLocaleDateString("en-GB")}</td><td>{r.customer}</td><td>{r.product}</td><td>{r.status}</td><td>{r.processor}</td>
              <td><button className="crm-button secondary" aria-expanded={expanded===r.reference} onClick={()=>setExpanded(expanded===r.reference?"":r.reference)}>{expanded===r.reference?"Hide details":"View details"}</button></td></tr>
            {expanded===r.reference&&<tr><td colSpan={6}><strong>{r.reference}</strong> · {r.phone}<br/>{r.details}</td></tr>}
          </Fragment>)}</tbody>
        </table></div>
        {!rows.length&&<p className="commerce-footnote">No customer requests yet.</p>}
        {(page>1||data.hasMore)&&<div className="commerce-sales-total">
          <button className="crm-button secondary" disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button>
          Page {page}<button className="crm-button secondary" disabled={!data.hasMore} onClick={()=>setPage(page+1)}>Next</button>
        </div>}
      </section>
      <section className="crm-panel"><div className="commerce-sales-total"><span>Total recorded payments</span><strong>{formatTZS(data.totalRecorded||0)}</strong></div>
        <div className="crm-table-scroll"><table className="crm-table"><thead><tr><th>Date</th><th>Invoice</th><th>Customer</th><th>Recorded by</th><th>Method</th><th>Reference</th><th>Amount</th></tr></thead>
          <tbody>{(data.payments||[]).map((p:any)=><tr key={p.id}><td>{new Date(p.createdAt).toLocaleDateString("en-GB")}</td><td>{p.invoice.number}</td><td>{p.invoice.customerName}</td><td>{p.processor}</td><td>{p.method}</td><td>{p.reference}</td><td>{formatTZS(Number(p.amount))}</td></tr>)}</tbody>
        </table></div><p className="commerce-footnote">Latest 200 payments shown; total includes all payments in your access scope.</p>
      </section>
    </>}
  </div>
}
function MerchantTemplate(){
  const [busy,setBusy]=useState(false), [status,setStatus]=useState("")
  return <form className="crm-panel crm-form merchant-template" onSubmit={async e=>{
    e.preventDefault()
    const form=e.currentTarget
    if(!confirm("Publish this blank form on the public website? Never upload a completed customer form here."))return
    setBusy(true);setStatus("")
    try{await request("/api/crm/lipa/form","POST",new FormData(form));form.reset();setStatus("The new blank PDF is live.")}
    catch(e){setStatus(e instanceof Error?e.message:"Upload failed.")}
    finally{setBusy(false)}
  }}>
    <h2>LIPA COMPANY MERCHANT FORM</h2>
    <a href="/api/lipa/form" download style={{textDecoration:"underline"}}>Download current blank form</a>
    <label>Public blank form (PDF, up to 5 MB)<input name="form" type="file" accept="application/pdf" required/></label>
    <button className="crm-button" disabled={busy}>{busy?"Publishing…":"Publish replacement PDF"}</button>
    {status&&<p role="status">{status}</p>}
  </form>
}
export function LipaAdmin(){
  const {data,busy,error,load}=useRecords("/api/crm/lipa"),[actionError,setError]=useState(""),[saving,setSaving]=useState(false)
  return <div className="crm-page"><Heading title="Lipa applications" description="Administrator-only documents and bank details. Download only for authorized registration work."><button className="crm-button secondary" disabled={busy} onClick={load}><RefreshCw size={15}/>Refresh</button></Heading><MerchantTemplate/>{actionError&&<p className="crm-error" role="alert">{actionError}</p>}<section className="crm-panel"><Feedback {...{error,busy,load}} empty={!data.applications?.length}/>{!error&&!busy&&(data.applications||[]).map((a:any)=><details key={a.id} className="commerce-order"><summary><strong>{a.businessName}</strong><span>{a.businessType}</span><span>{a.phone}</span><b className="commerce-status">{a.status}</b></summary><div className="commerce-order-details"><p>Reference: {a.id}</p><dl className="application-detail-grid">{Object.entries(a.details).filter(([k])=>!["businessType","consent"].includes(k)).map(([key,value])=><div key={key}><dt>{key.replace(/([A-Z])/g," $1")}</dt><dd>{typeof value==="boolean"?(value?"Yes":"No"):String(value||"")}</dd></div>)}</dl><h3>Private documents</h3><ul>{a.documents.map((d:any)=><li key={d.id}><a href={`/api/crm/documents/${d.id}`}>{d.documentType==="webform"?"LIPA COMPANY MERCHANT FORM":d.documentType}: {d.originalName}  Download ({Math.ceil(d.bytes/1024)} KB)</a></li>)}</ul><form className="crm-form" onSubmit={async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));setSaving(true);setError("");try{await request("/api/crm/lipa","PATCH",{id:a.id,status:f.status,reviewNote:f.reviewNote});await load()}catch(e){setError(e instanceof Error?e.message:"Review update failed")}finally{setSaving(false)}}}><div className="crm-form-grid"><label>Review status<select name="status" defaultValue={a.status}>{["NEW","REVIEWING","MISSING_DOCUMENTS","APPROVED","REJECTED"].map(s=><option key={s}>{s}</option>)}</select></label><label>Private review note<textarea name="reviewNote" defaultValue={a.reviewNote} maxLength={3000}/></label></div><button className="crm-button" disabled={saving}>Save review</button></form></div></details>)}</section></div>
}
