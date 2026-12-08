import "server-only"
import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { getStaff, sameOrigin } from "@/lib/crm/session"
import { catalogueSeed, InvoiceTotalError, type CatalogueProduct } from "./contracts"
import type { CatalogueEntry } from "@prisma/client"
import { RequestBodyError } from "@/lib/request-body"
import { getAvailability } from "./availability"
import { moduleForPath } from "@/lib/crm/access"

export class CommerceError extends Error {
  constructor(message: string, public status = 400) { super(message) }
}
export async function commerceStaff(request?: Request, manager = false) {
  if (request && request.method !== "GET" && !sameOrigin(request)) throw new CommerceError("Invalid origin", 403)
  const staff = await getStaff()
  if (!staff) throw new CommerceError("Staff sign-in required", 401)
  const module = request && moduleForPath(new URL(request.url).pathname)
  if (module && !staff.modules.includes(module)) throw new CommerceError("You do not have access to this CRM section.", 403)
  if (manager && !staff.managesAll) throw new CommerceError("Administrator access required", 403)
  return staff
}
export function commerceError(error: unknown) {
  if (error instanceof CommerceError || error instanceof RequestBodyError) return NextResponse.json({ error: error.message }, { status: error.status })
  if (error instanceof InvoiceTotalError) return NextResponse.json({error:error.message},{status:400})
  if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0].message }, { status: 400 })
  if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  if (typeof error === "object" && error && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That identifier already exists. Refresh before retrying." }, { status: 409 })
  return NextResponse.json({ error: "Database/storage unavailable. No success has been confirmed. Check the connection and retry." }, { status: 503 })
}
export function publicProduct(p: CatalogueEntry): CatalogueProduct {
  return { id: p.id, slug: p.slug, name: { en: p.nameEn, sw: p.nameSw || p.nameEn },
    category: p.category as CatalogueProduct["category"], kind: p.kind as CatalogueProduct["kind"],
    billingPeriod: p.billingPeriod as CatalogueProduct["billingPeriod"], priceTZS: Number(p.price),
    description: p.description, image: p.imageUrl, specs: Array.isArray(p.specs) ? p.specs.map(String) : [],
    network: p.network as CatalogueProduct["network"], speedMbps: p.speedMbps,
    stock: p.stock, availabilityOverride: p.availabilityOverride, inStock: getAvailability(p) === "AVAILABLE", published: p.published }
}
export function productRow(p: CatalogueProduct) {
  return { slug: p.slug, nameEn: p.name.en, nameSw: p.name.sw, description: p.description, category: p.category,
    kind: p.kind, billingPeriod: p.billingPeriod, price: p.priceTZS, imageUrl: p.image, specs: p.specs,
    network: p.network, speedMbps: p.speedMbps, stock: p.kind === "PLAN" ? null : p.stock,
    availabilityOverride: p.availabilityOverride,
    inStock: p.availabilityOverride === undefined ? p.inStock : p.availabilityOverride === null,
    published: p.published }
}
export async function publicCatalogue() {
  if(process.env.CATALOGUE_PREVIEW==="true"&&!process.env.DATABASE_URL?.startsWith("mysql://")) {
    return {products:catalogueSeed,preview:true}
  }
  try {
    const entries = await prisma.catalogueEntry.findMany({ where: { published: true }, orderBy: { createdAt: "asc" } })
    return { products: entries.map(publicProduct), preview: false }
  } catch (error) {
    if (process.env.CATALOGUE_PREVIEW === "true") return { products: catalogueSeed, preview: true }
    throw error
  }
}
export const noStore = { "Cache-Control": "private, no-store" }
