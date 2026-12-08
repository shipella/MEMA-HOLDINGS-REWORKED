import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { publicProduct, CommerceError, commerceError } from "@/lib/commerce/server"
import { buildWhatsAppLink, calcTotals, generateOrderNumber, validateMpesaPhone, type CartLine } from "@/lib/store/cart"
import { getClientIp, rateLimit } from "@/lib/rate-limit"
import { sameOrigin } from "@/lib/crm/session"
import { limitedJson } from "@/lib/request-body"
import { getAvailability } from "@/lib/commerce/availability"
import { z } from "zod"

const input = z.object({
  items: z.array(z.object({ id: z.string().min(1).max(191), qty: z.number().int().min(1).max(99) })).min(1).max(50),
  phone: z.string().max(30),
  customerName: z.string().trim().min(1).max(120),
  customerEmail: z.union([z.literal(""), z.email().max(191)]).optional().default(""),
  promo: z.string().max(30).nullable().optional(),
}).refine(v => new Set(v.items.map(i => i.id)).size === v.items.length, "Merge duplicate cart items before submitting.")
export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 })
    if (!rateLimit(`orders:${getClientIp(request)}`, 10, 3600000)) return NextResponse.json({ error: "Too many requests. Please call MEMA." }, { status: 429 })
    const body = input.parse(await limitedJson(request, 64 * 1024))
    const phone = validateMpesaPhone(body.phone)
    if (!phone.valid) return NextResponse.json({ error: phone.error }, { status: 400 })
    const orderNumber = generateOrderNumber(new Date())
    const { lines, totals } = await prisma.$transaction(async tx => {
      const rows = await tx.catalogueEntry.findMany({ where: { id: { in: body.items.map(i => i.id) }, published: true } })
      const lines: CartLine[] = body.items.map(entry => {
        const row = rows.find(p => p.id === entry.id)
         if (!row || getAvailability(row) !== "AVAILABLE" || row.stock !== null && row.stock < entry.qty) throw new CommerceError("An item is no longer available in the requested quantity. Refresh your cart and choose an available device or plan.", 409)
        return { product: publicProduct(row), qty: entry.qty }
      })
      const totals = calcTotals(lines, body.promo)
      await tx.order.create({
      data: {
        orderNumber, customerName: body.customerName, customerEmail: body.customerEmail,
        customerPhone: phone.normalized!, totalAmount: totals.totalTZS, status: "PENDING",
        notes: `Website enquiry only. Payment not collected. Promo=${body.promo || "none"}`,
        items: { create: lines.map(line => ({ productSku: line.product.id, productName: line.product.name.en + (line.product.billingPeriod === "month" ? " — monthly plan" : ""), quantity: line.qty, price: line.product.priceTZS })) },
      },
      })
      return { lines, totals }
    })
    return NextResponse.json({
      orderId: orderNumber, status: "pending", totalTZS: totals.totalTZS, mock: false,
      whatsappLink: buildWhatsAppLink(lines, totals, phone.normalized!, "cod", { customerName: body.customerName, orderNumber, enquiryOnly: true }),
      message: "Your order enquiry is saved. MEMA will confirm stock, pricing, delivery and payment arrangements. No payment has been collected.",
    }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0].message }, { status: 400 })
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
    return commerceError(error)
  }
}
