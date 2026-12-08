import { notFound } from "next/navigation"
import ProductDetail from "@/components/site/product-detail"
import { SiteShell } from "@/components/site/pages"
import { publicCatalogue } from "@/lib/commerce/server"
export const dynamic = "force-dynamic"
export default async function Page({ params }: { params:Promise<{slug:string}> }) {
  const {slug}=await params
  let result
  try{result=await publicCatalogue()}catch{return <SiteShell><section className="page-intro"><div className="site-wrap"><h1>Catalogue temporarily unavailable.</h1><p>Please retry or contact MEMA. We cannot confirm current stock while the database is offline.</p></div></section></SiteShell>}
  const product=result.products.find(p=>p.slug===slug)
  if(!product)notFound()
  return <ProductDetail product={product}/>
}
