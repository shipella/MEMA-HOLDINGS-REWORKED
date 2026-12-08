import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { invoiceLineInput, invoiceTotals } from "@/lib/commerce/contracts"
import { commerceStaff, commerceError, CommerceError, noStore } from "@/lib/commerce/server"
const issuerInput = z.object({
  name: z.string().trim().min(2).max(150).default("MEMA Holdings Ltd"),
  address: z.string().max(500).default("Victoria House, 2nd floor Wing B, New Bagamoyo Road, Dar es Salaam"),
  phone: z.string().max(40).default("+255 753 221 868"), email: z.union([z.email(), z.literal("")]).default("info@mema.co.tz"),
  bank: z.string().max(1000).default(""), mobile: z.string().max(1000).default(""),
})
const input = z.object({
  orderId: z.number().int().positive().optional(), customerName: z.string().trim().max(200).default(""),
  customerPhone: z.string().max(40).default(""), customerEmail: z.union([z.email(),z.literal("")]).default(""),
  customerAddress: z.string().max(1000).default(""), lines: z.array(invoiceLineInput).max(50).default([]),
  discount: z.number().int().min(0).max(1000000000).default(0), due: z.string().min(1).max(100).default("On receipt"),
  notes: z.string().max(3000).default(""), issuer: issuerInput.default(() => issuerInput.parse({})),
})
export async function GET(request: Request) {
  try {
    const staff = await commerceStaff(request)
    const invoices = await prisma.salesInvoice.findMany({ where: staff.managesAll ? {} : { OR: [{ createdBy: staff.id }, { order: { userId: staff.id } }] }, orderBy: { createdAt: "desc" }, take: 200, include: { payments: true } })
    return NextResponse.json({ invoices }, { headers: noStore })
  } catch (e) { return commerceError(e) }
}
export async function POST(request: Request) {
  try {
    const staff = await commerceStaff(request, true), value = input.parse(await request.json())
    let lines = value.lines, discount = value.discount
    let customerName = value.customerName, customerPhone = value.customerPhone, customerEmail = value.customerEmail
    if (value.orderId) {
      const order = await prisma.order.findUnique({ where: { id: value.orderId }, include: { items: true } })
      if (!order || order.status === "CANCELLED") throw new CommerceError("Choose a non-cancelled order.", 404)
      lines = order.items.map(i => ({ description: i.productName, quantity: i.quantity, rate: Number(i.price) }))
      discount = invoiceTotals(lines).subtotal - Number(order.totalAmount)
      customerName = order.customerName; customerPhone = order.customerPhone; customerEmail = order.customerEmail
    }
    if (!customerName || !customerPhone) throw new CommerceError("Customer name and phone are required.")
    const totals = invoiceTotals(lines, discount)
    const invoice = await prisma.salesInvoice.create({ data: {
      number: `MEMA-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${randomUUID().slice(0,8).toUpperCase()}`,
      orderId: value.orderId, customerName, customerPhone, customerEmail, customerAddress: value.customerAddress,
      issuer: value.issuer, lines, ...totals, due: value.due, notes: value.notes, createdBy: staff.id,
    } })
    return NextResponse.json({ invoice }, { status: 201, headers: noStore })
  } catch (e) { return commerceError(e) }
}
