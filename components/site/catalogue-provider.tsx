"use client"
import { createContext, useContext, useEffect, useState } from "react"
import type { CatalogueProduct } from "@/lib/commerce/contracts"
type CatalogueState = { products: CatalogueProduct[]; loading: boolean; preview: boolean; error: string }
const Context = createContext<CatalogueState>({ products: [], loading: true, preview: false, error: "" })
export function CatalogueProvider({ children }: { children: React.ReactNode }) {
  const [state,setState]=useState<CatalogueState>({ products:[],loading:true,preview:false,error:"" })
  useEffect(()=>{
    const controller=new AbortController()
    fetch("/api/catalogue",{cache:"no-store",signal:controller.signal}).then(async r=>{
      const json=await r.json()
      if(!r.ok)throw new Error("Catalogue unavailable. Please retry or contact MEMA.")
      setState({products:json.products,preview:json.preview,loading:false,error:""})
    }).catch(e=>{if(e.name!=="AbortError")setState({products:[],preview:false,loading:false,error:e.message})})
    return()=>controller.abort()
  },[])
  return <Context.Provider value={state}>{children}</Context.Provider>
}
export const useCatalogue=()=>useContext(Context)
export function CatalogueStatus(){
  const state=useCatalogue()
  if(state.loading)return <p role="status">Loading the current catalogue…</p>
  if(state.error)return <p role="alert" className="form-error">{state.error} <button onClick={()=>location.reload()}>Retry</button></p>
  return state.preview?<p className="catalogue-preview">CATALOGUE PREVIEW — database offline. Stock and prices are unverified; checkout requires MySQL.</p>:null
}
