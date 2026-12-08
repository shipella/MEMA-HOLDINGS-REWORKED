"use client"
import { useEffect, useState, useCallback, useRef } from "react"
import { Plus, X, Search, Download, RefreshCw, ArrowLeft, ArrowRight, FolderOpen } from "lucide-react"
import { resources } from "@/lib/crm/resources"
import { csvCell } from "@/lib/crm/validation"
type Row = Record<string, unknown>
function value(row: Row, key: string): string {
  const raw = key.split(".").reduce<unknown>((v,k) => v && typeof v === "object" ? (v as Row)[k] : undefined, row)
  if (raw === null || raw === undefined || raw === "") return "—"
  if (key === "createdAt") return new Date(String(raw)).toLocaleDateString("en-GB")
  return String(raw)
}
export default function Records({ resource, canCreate = true }: { resource: string; canCreate?: boolean }) {
  const config = resources[resource]
  const [rows,setRows]=useState<Row[]>([]),[total,setTotal]=useState(0),[page,setPage]=useState(1),[busy,setBusy]=useState(true),[error,setError]=useState(""),[query,setQuery]=useState(""),[status,setStatus]=useState("ALL")
  const [show,setShow]=useState(false),[saving,setSaving]=useState(false),[formError,setFormError]=useState(""),[message,setMessage]=useState("")
  const formRef = useRef<HTMLFormElement>(null), opener = useRef<HTMLButtonElement>(null)
  const load = useCallback(async () => {
    setBusy(true);setError("")
    try {
      const res=await fetch(`/api/crm/${resource}?page=${page}`,{cache:"no-store"}),data=await res.json()
      if(!res.ok)throw new Error(data.error||"Records unavailable")
      setRows(data.rows);setTotal(data.total)
    }catch(err){setRows([]);setError(err instanceof Error?err.message:"Connection unavailable")}
    finally{setBusy(false)}
  },[page,resource])
  useEffect(()=>{void load()},[load])
  useEffect(()=>{if(canCreate && new URLSearchParams(window.location.search).get("new"))setShow(true)},[canCreate])
  useEffect(()=>{if(show)formRef.current?.querySelector("input")?.focus()},[show])
  const filtered=rows.filter(row=>(status==="ALL"||row.status===status)&&config.columns.some(([key])=>value(row,key).toLowerCase().includes(query.toLowerCase())))
  const close=()=>{setShow(false);setFormError("");opener.current?.focus()}
  return <div className="crm-page"><div className="crm-page-heading"><div><span className="crm-overline">MEMA WORKSPACE</span><h1>{config.title}</h1><p>{config.description}</p></div><div className="crm-header-actions"><button className="crm-button secondary" disabled={!filtered.length||busy} onClick={()=>{
    const csv=[config.columns.map(([,title])=>csvCell(title)).join(","),...filtered.map(r=>config.columns.map(([key])=>csvCell(value(r,key))).join(","))].join("\r\n")
    const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a")
    a.href=url;a.download=`mema-${resource}-page-${page}.csv`;a.click();URL.revokeObjectURL(url)
  }}><Download size={15}/>Export page</button>{canCreate && <button ref={opener} className="crm-button" onClick={()=>{setShow(!show);setMessage("")}}><Plus size={16}/>{resource === "knowledge" ? "Upload PDF" : `New ${config.singular}`}</button>}</div></div>
    {message&&<div role="status" className="crm-success">{message}</div>}
    {show&&<form ref={formRef} className="crm-form crm-panel" onKeyDown={e=>{if(e.key==="Escape")close()}} onSubmit={async e=>{
      e.preventDefault();setSaving(true);setFormError("")
      const data=new FormData(e.currentTarget)
      const request = resource === "knowledge" ? { body: data } : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(data)) }
      try{const res=await fetch(`/api/crm/${resource}`,{method:"POST",...request}),json=await res.json()
        if(!res.ok)throw new Error(json.error||"Could not save")
        close();setMessage(`${config.singular[0].toUpperCase()+config.singular.slice(1)} saved to your database.`);await load()
      }catch(err){setFormError(err instanceof Error?err.message:"Could not save")}finally{setSaving(false)}
    }}><div className="panel-heading"><h2>{resource === "knowledge" ? "Upload a knowledge base PDF" : `New ${config.singular}`}</h2><button type="button" className="crm-icon-button" aria-label="Close new record form" onClick={close}><X size={20}/></button></div><div className="crm-form-grid">{config.fields.map(field=><label key={field.key}>{field.label}{field.required?" *":""}{field.options?<select name={field.key}>{field.options.map(o=><option key={o}>{o}</option>)}</select>:<input name={field.key} type={field.type||"text"} accept={field.type==="file"?"application/pdf,.pdf":undefined} required={field.required} maxLength={field.key==="location"?500:190} min={field.type==="number"?"1":undefined} step={["amount","target"].includes(field.key)?"0.01":undefined}/>}</label>)}</div>{formError&&<p role="alert" className="crm-error">{formError}</p>}<div className="crm-form-actions"><button className="crm-button" disabled={saving}>{saving?"Saving…":"Save to workspace"}</button><button className="crm-button secondary" type="button" onClick={close}>Cancel</button></div></form>}
    <section className="crm-panel"><div className="crm-records-toolbar"><label className="crm-search"><Search size={17}/><input placeholder={`Search ${config.title.toLowerCase()} on this page…`} aria-label="Search current page" value={query} onChange={e=>setQuery(e.target.value)}/></label><div>{config.statuses&&<select aria-label="Filter status on this page" value={status} onChange={e=>setStatus(e.target.value)}><option value="ALL">All statuses</option>{config.statuses.map(s=><option key={s}>{s}</option>)}</select>}<button className="crm-icon-button" aria-label="Refresh records" onClick={load} disabled={busy}><RefreshCw size={17}/></button></div></div>
    {error?<div className="crm-error" role="alert">{error}<button onClick={load}>Retry</button></div>:<><div className="crm-table-scroll"><table className="crm-table"><thead><tr>{config.columns.map(([key,label])=><th key={key}>{label}</th>)}</tr></thead><tbody>{filtered.map(row=><tr key={String(row.id)}>{config.columns.map(([key])=><td key={key}>{key==="status"&&config.statuses?<select className={`status-select status-${row.status}`} aria-label={`Status for ${row.name}`} value={String(row.status)} disabled={saving} onChange={async e=>{
      const next=e.target.value;setSaving(true);setMessage("")
      try{const res=await fetch(`/api/crm/${resource}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:row.id,status:next})}),json=await res.json();if(!res.ok)throw new Error(json.error);await load();setMessage("Status saved.")}catch(err){setMessage(err instanceof Error?err.message:"Update failed")}finally{setSaving(false)}
    }}>{config.statuses.map(s=><option key={s}>{s}</option>)}</select>:key==="fileUrl"&&/^\/api\/crm\/knowledge\/\d+\/pdf$/.test(value(row,key))?<a href={value(row,key)}>Download PDF</a>:key==="fileUrl"&&/^https:\/\//.test(value(row,key))?<a target="_blank" rel="noreferrer" href={value(row,key)}>Open existing document ↗</a>:key==="phone"?<a href={`tel:${value(row,key)}`}>{value(row,key)}</a>:value(row,key)}</td>)}</tr>)}</tbody></table></div>{!filtered.length&&<div className="crm-empty"><FolderOpen size={30}/><h3>{busy?"Loading your records…":rows.length?"No matching records":"No records yet"}</h3><p>{busy?"Fetching records securely from MySQL.":rows.length?"Try a different search or status.":canCreate?`Add your first ${config.singular} to get started.`:"An administrator can add documents here."}</p></div>}</>}
    <div className="crm-pagination"><span>{busy?"Loading…":`${filtered.length} shown · ${total} total records`}<small>Search, status filter and export apply to this page.</small></span><div><button className="crm-icon-button" aria-label="Previous page" disabled={page===1||busy} onClick={()=>setPage(page-1)}><ArrowLeft size={17}/></button><span>Page {page} of {Math.max(1,Math.ceil(total/50))}</span><button className="crm-icon-button" aria-label="Next page" disabled={page*50>=total||busy} onClick={()=>setPage(page+1)}><ArrowRight size={17}/></button></div></div></section>
  </div>
}
