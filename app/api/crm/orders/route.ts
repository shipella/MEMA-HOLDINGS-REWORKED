import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { commerceStaff, commerceError, CommerceError, noStore } from "@/lib/commerce/server"
import { getAvailability } from "@/lib/commerce/availability"
export async function GET(request: Request) {
  try {
    const staff = await commerceStaff(request)
    const orders = await prisma.order.findMany({ where: staff.managesAll ? {} : { userId: staff.id }, orderBy: { createdAt: "desc" }, take: 200,
      include: { items: true, salesInvoice: { select: { id: true, number: true } } } })
    return NextResponse.json({ orders }, { headers: noStore })
  } catch (e) { return commerceError(e) }
}
export async function PATCH(request: Request) {
  try {
    const staff = await commerceStaff(request, true)
    const input = z.object({ id: z.number().int().positive(), status: z.enum(["CONFIRMED","PROCESSING","COMPLETED","CANCELLED"]) }).parse(await request.json())
    const order = await prisma.$transaction(async tx => {
      const row = await tx.order.findUnique({ where: { id: input.id }, include: { items: true } })
      if (!row) throw new CommerceError("Order not found", 404)
      const next: Record<string,string[]> = { PENDING: ["CONFIRMED","CANCELLED"], CONFIRMED: ["PROCESSING","CANCELLED"], PROCESSING: ["COMPLETED","CANCELLED"], COMPLETED: [], CANCELLED: [] }
      if (!next[row.status].includes(input.status)) throw new CommerceError("That order transition is not allowed. Refresh its current status.", 409)
      const changed = await tx.order.updateMany({ where: { id: row.id, status: row.status }, data: { status: input.status, processedBy: staff.id } })
      if (changed.count !== 1) throw new CommerceError("Order changed. Refresh before retrying.", 409)
      if (input.status === "CONFIRMED") for (const item of row.items) {
        const product = await tx.catalogueEntry.findUnique({ where: { id: item.productSku } })
        if (!product || !product.published || getAvailability(product) !== "AVAILABLE") throw new CommerceError(`${item.productName} is unavailable.`, 409)
        if (product.stock !== null) {
          const reserved = await tx.catalogueEntry.updateMany({ where: { id: product.id, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } })
          if (reserved.count !== 1) throw new CommerceError("Insufficient stock to confirm this order.", 409)
        }
      }
      if (input.status === "CANCELLED" && row.status !== "PENDING") for (const item of row.items) {
        await tx.catalogueEntry.updateMany({ where: { id: item.productSku, stock: { not: null } }, data: { stock: { increment: item.quantity } } })
      }
      return { id: row.id, status: input.status }
    }, { isolationLevel: "Serializable" })
    return NextResponse.json({ order }, { headers: noStore })
  } catch (e) { return commerceError(e) }
}
