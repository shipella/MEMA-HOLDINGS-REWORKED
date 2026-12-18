import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { commerceStaff, commerceError, CommerceError, noStore } from "@/lib/commerce/server"
export async function GET(request: Request) {
  try {
    const staff = await commerceStaff(request)
    const where = staff.managesAll ? {} : { invoice: { createdBy: staff.id } }
    const page = z.coerce.number().int().min(1).max(10000).parse(new URL(request.url).searchParams.get("page") ?? 1)
    const size = 25
    const recent = { take: page * size + 1, orderBy: [{ createdAt: "desc" as const }, { id: "desc" as const }] }
    const [payments, sum, leads, orders, applications] = await Promise.all([
      prisma.salePayment.findMany({ where, orderBy: { createdAt: "desc" }, take: 200, include: { invoice: { select: { number: true, customerName: true } } } }),
      prisma.salePayment.aggregate({ where, _sum: { amount: true } }),
      staff.modules.includes("leads") ? prisma.lead.findMany({
        ...recent, where: staff.managesAll ? {} : { ownerId: staff.id },
        select: { id:true, name:true, phone:true, location:true, planType:true, packageSelected:true, createdAt:true, status:true, processedBy:true },
      }) : [],
      staff.modules.includes("orders") ? prisma.order.findMany({
        ...recent, where: staff.managesAll ? {} : { userId: staff.id },
        select: { orderNumber:true, customerName:true, customerPhone:true, totalAmount:true, createdAt:true, status:true, processedBy:true,
          items:{select:{productName:true,quantity:true}}, salesInvoice:{select:{createdBy:true,number:true}} },
      }) : [],
      staff.modules.includes("lipa") ? prisma.lipaApplication.findMany({
        ...recent, select:{id:true,businessName:true,businessType:true,phone:true,createdAt:true,status:true,reviewedBy:true},
      }) : [],
    ])
    const rows = [
      ...leads.map(l=>({reference:`Lead #${l.id}`,customer:l.name,phone:l.phone,product:l.planType,
        details:[l.packageSelected,l.location].filter(Boolean).join(" · "),status:l.status,createdAt:l.createdAt,actor:l.processedBy})),
      ...orders.map(o=>({reference:o.orderNumber,customer:o.customerName,phone:o.customerPhone,product:"Order",
        details:[...o.items.map(i=>`${i.quantity} × ${i.productName}`),`TZS ${o.totalAmount}`,o.salesInvoice?.number].filter(Boolean).join(" · "),
        status:o.status,createdAt:o.createdAt,actor:o.processedBy ?? o.salesInvoice?.createdBy})),
      ...applications.map(a=>({reference:a.id,customer:a.businessName,phone:a.phone,product:"Lipa Kwa Simu",
        details:a.businessType,status:a.status,createdAt:a.createdAt,actor:a.reviewedBy})),
    ].sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime())
    const visible = rows.slice((page-1)*size,page*size)
    const ids = [...visible.map(r=>r.actor),...payments.map(p=>p.recordedBy)].filter((id):id is number=>id!=null)
    const users = await prisma.user.findMany({where:{id:{in:[...new Set(ids)]}},select:{id:true,name:true}})
    const names = new Map(users.map(u=>[u.id,u.name]))
    const processor = (id:number)=>names.get(id) || `Former staff #${id}`
    return NextResponse.json({
      requests:visible.map(({actor,...r})=>({...r,processor:actor ? processor(actor) :
        ["NEW","PENDING"].includes(r.status) ? "Awaiting review" : "Not recorded"})),
      hasMore:rows.length>page*size,
      payments:payments.map(p=>({...p,processor:processor(p.recordedBy)})), totalRecorded: Number(sum._sum.amount || 0)
    }, { headers: noStore })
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
