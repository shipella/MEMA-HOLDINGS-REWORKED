import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { productInput, type CatalogueProduct } from "@/lib/commerce/contracts"
import { commerceStaff, commerceError, publicProduct, productRow, noStore } from "@/lib/commerce/server"
export async function GET(request: Request) {
  try {
    await commerceStaff(request)
    return NextResponse.json({ products: (await prisma.catalogueEntry.findMany({ orderBy: { createdAt: "desc" }, take: 500 })).map(publicProduct) }, { headers: noStore })
  } catch (e) { return commerceError(e) }
}
export async function DELETE(request: Request) {
  try {
    await commerceStaff(request, true)
    const {id} = await request.json()
    if (typeof id !== "string" || !id) return NextResponse.json({error:"Product ID required"},{status:400})
    await prisma.catalogueEntry.delete({where:{id}})
    return NextResponse.json({ok:true},{headers:noStore})
  } catch(e) {return commerceError(e)}
}
export async function POST(request: Request) {
  try {
    await commerceStaff(request, true)
    const input = productInput.parse(await request.json()) as CatalogueProduct
    const row = await prisma.catalogueEntry.create({ data: productRow(input) })
    return NextResponse.json({ product: publicProduct(row) }, { status: 201, headers: noStore })
  } catch (e) { return commerceError(e) }
}
export async function PATCH(request: Request) {
  try {
    await commerceStaff(request, true)
    const input = productInput.parse(await request.json()) as CatalogueProduct
    if (!input.id) return NextResponse.json({ error: "Product ID required" }, { status: 400 })
    const row = await prisma.catalogueEntry.update({ where: { id: input.id }, data: productRow(input) })
    return NextResponse.json({ product: publicProduct(row) }, { headers: noStore })
  } catch (e) { return commerceError(e) }
}
