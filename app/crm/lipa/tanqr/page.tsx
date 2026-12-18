"use client"

import { useEffect, useState } from "react"
import { merchantInput, type Merchant } from "@/lib/commerce/tanqr"

type RecordRow = Merchant & {createdAt:string}
const endpoint = "/api/crm/lipa/tanqr"

export default function Tanqr() {
  const [rows,setRows] = useState<RecordRow[]>()
  const [busy,setBusy] = useState("")
  const [error,setError] = useState("")
  useEffect(()=>{
    fetch(endpoint,{cache:"no-store"}).then(async r=>{
      if(!r.ok) throw Error()
      setRows(await r.json())
    }).catch(()=>setError("Could not load merchant history. Reload the page to retry."))
  },[])

  async function download(input: Merchant, create=false) {
    const parsed = merchantInput.safeParse(input)
    if (!parsed.success) return setError(parsed.error.issues[0].message)
    const merchant = parsed.data
    setBusy(merchant.number)
    setError("")
    try {
      const [{merchantPdf},canvas] = await Promise.all([import("@/lib/commerce/tanqr-pdf"),fetch("/media/tanqr-canvas.pdf")])
      if (!canvas.ok) throw Error("The TANQR template is unavailable.")
      const pdf = await merchantPdf(merchant,await canvas.arrayBuffer())
      if (create) {
        const response = await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(merchant)})
        const row = await response.json()
        if (!response.ok) throw Error(row.error)
        setRows(old=>old?.some(r=>r.number===row.number)?old:[row,...old??[]])
      }
      const link = document.createElement("a")
      link.href = URL.createObjectURL(new Blob([new Uint8Array(pdf)],{type:"application/pdf"}))
      link.download = `${merchant.name.replace(/[^A-Z0-9]+/g,"_")}_${merchant.number}.pdf`
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),60000)
    } catch(e) {setError(e instanceof Error?e.message:"Could not generate PDF. Please retry.")}
    finally {setBusy("")}
  }
  return <div className="crm-page">
    <div className="crm-page-heading"><div><h1>Lipa TANQR</h1><p>Check the account name and number before printing. PDFs are generated on this device.</p></div></div>
    <form className="crm-panel crm-form" onSubmit={e=>{
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      void download({name:String(data.get("name")),number:String(data.get("number"))},true)
    }}>
      <div className="crm-form-grid">
        <label>Lipa account name<input name="name" required maxLength={99} defaultValue="LIPA " placeholder="LIPA DUKA"/></label>
        <label>Lipa number (9 digits)<input name="number" required inputMode="numeric" pattern="[0-9]{9}" maxLength={9} placeholder="012345678"/></label>
      </div>
      <button className="crm-button" disabled={!!busy||!rows}>{busy?`Preparing ${busy}…`:"Generate and download PDF"}</button>
      {error&&<p className="crm-error" role="alert">{error}</p>}
    </form>
    <section className="crm-panel"><h2>Merchant history</h2>
      {!rows ? !error&&<p>Loading merchants…</p> : !rows.length?<p>No merchants yet.</p>:
        <div className="crm-table-scroll"><table className="crm-table">
          <thead><tr><th>Account name</th><th>Lipa number</th><th>Created</th><th>Action</th></tr></thead>
          <tbody>{rows.map(r=><tr key={r.number}><td>{r.name}</td><td>{r.number}</td>
            <td>{new Date(r.createdAt).toLocaleDateString("en-GB",{timeZone:"Africa/Dar_es_Salaam"})}</td>
            <td><button className="crm-button secondary" disabled={!!busy} onClick={()=>download(r)}>Regenerate PDF</button></td>
          </tr>)}</tbody></table></div>}
    </section>
  </div>
}
