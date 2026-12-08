import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { commerceStaff, commerceError, CommerceError, noStore } from "@/lib/commerce/server"
export async function GET(request: Request) {
  try {
    const staff = await commerceStaff(request)
    const where = staff.managesAll ? {} : { invoice: { createdBy: staff.id } }
    const [payments, sum] = await Promise.all([
      prisma.salePayment.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { invoice: { select: { number: true, customerName: true } } } }),
      prisma.salePayment.aggregate({ where, _sum: { amount: true } }),
    ])
    return NextResponse.json({ payments, totalRecorded: Number(sum._sum.amount || 0) }, { headers: noStore })
  } catch (e) { return commerceError(e) }
}
export async function POST(request: Request) {
  try {
    const staff = await commerceStaff(request, true)
    const value = z.object({ invoiceId: z.string().uuid(), amount: z.number().int().positive().max(1000000000000),
      method: z.enum(["CASH","BANK","MPESA","OTHER"]), reference: z.string().trim().max(150).default("") }).parse(await request.json())
    const payment = await prisma.$transaction(async tx => {
      const invoice = await tx.salesInvoice.findUnique({ where: { id: value.invoiceId } })
      if (!invoice || invoice.status === "VOID") throw new CommerceError("Invoice unavailable", 404)
      const paid = Number(invoice.paid) + value.amount
      if (paid > Number(invoice.total)) throw new CommerceError("Payment exceeds the outstanding balance.", 409)
      const changed = await tx.salesInvoice.updateMany({ where: { id: invoice.id, version: invoice.version },
        data: { paid, status: paid === Number(invoice.total) ? "PAID" : "PART_PAID", version: { increment: 1 } } })
      if (changed.count !== 1) throw new CommerceError("Invoice changed. Refresh before recording payment.", 409)
      return tx.salePayment.create({ data: { invoiceId: invoice.id, amount: value.amount, method: value.method, reference: value.reference || `MANUAL-${randomUUID()}`, recordedBy: staff.id } })
    }, { isolationLevel: "Serializable" })
    return NextResponse.json({ payment }, { status: 201, headers: noStore })
  } catch (e) { return commerceError(e) }
}
