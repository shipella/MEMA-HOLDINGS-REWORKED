import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getStaff } from "@/lib/crm/session"

export const dynamic = "force-dynamic"

type SeriesPoint = { label: string; invoiced: number; paid: number }

const dayKey = (date: Date) => date.toISOString().slice(0, 10)
const monthKey = (date: Date) => date.toISOString().slice(0, 7)

function utcDate(year: number, month: number, day = 1) {
  return new Date(Date.UTC(year, month, day))
}

export async function GET() {
  try {
    const staff = await getStaff()
    if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (!staff.modules.includes("overview")) return NextResponse.json({ error: "Overview access required" }, { status: 403 })

    const can = (module: string) => staff.modules.includes(module as never)
    const scope = staff.managesAll ? {} : { ownerId: staff.id }
    const orderScope = staff.managesAll ? {} : { userId: staff.id }
    const invoiceScope = staff.managesAll ? {} : { OR: [{ createdBy: staff.id }, { order: { userId: staff.id } }] }
    const paymentScope = staff.managesAll ? {} : { invoice: { createdBy: staff.id } }
    const now = new Date()
    const seriesStart = utcDate(now.getUTCFullYear() - 1, now.getUTCMonth(), 1)

    const [
      leads, opportunities, won, openOpportunities, cases, credit, pipeline, products, recent,
      salesAggregate, ordersCount, pendingOrders, recentSales, lowStock, topProductGroups,
      invoiceRows, paymentRows,
    ] = await Promise.all([
      can("leads") ? prisma.lead.count({ where: scope }) : null,
      can("opportunities") ? prisma.opportunity.count({ where: scope }) : null,
      can("opportunities") ? prisma.opportunity.count({ where: { ...scope, status: "WON" } }) : null,
      can("opportunities") ? prisma.opportunity.count({ where: { ...scope, status: { in: ["NEW", "ASSIGNED", "IN_PROGRESS"] } } }) : null,
      can("cases") ? prisma.case.count({ where: { ...scope, status: { in: ["OPEN", "IN_PROGRESS"] } } }) : null,
      can("credit") ? prisma.credit.aggregate({ where: scope, _sum: { amount: true } }) : null,
      can("leads") ? prisma.lead.groupBy({ by: ["status"], where: scope, _count: { id: true } }) : [],
      can("opportunities") ? prisma.opportunity.groupBy({ by: ["productType"], where: scope, _count: { id: true } }) : [],
      can("leads") ? prisma.lead.findMany({ where: scope, orderBy: { createdAt: "desc" }, take: 6, select: { id: true, name: true, planType: true, status: true, createdAt: true } }) : [],
      can("sales-invoices") ? prisma.salesInvoice.aggregate({
        where: { ...invoiceScope, status: { not: "VOID" } }, _sum: { total: true, paid: true },
      }) : null,
      can("orders") ? prisma.order.count({ where: orderScope }) : null,
      can("orders") ? prisma.order.count({ where: { ...orderScope, status: "PENDING" } }) : null,
      can("sales-invoices") ? prisma.salesInvoice.findMany({
        where: invoiceScope, orderBy: { createdAt: "desc" }, take: 5,
        select: { id: true, number: true, customerName: true, total: true, paid: true, status: true, createdAt: true },
      }) : [],
      can("catalogue") ? prisma.catalogueEntry.findMany({
        where: { published: true, stock: { not: null, lte: 5 } }, orderBy: [{ stock: "asc" }, { nameEn: "asc" }], take: 5,
        select: { id: true, slug: true, nameEn: true, stock: true, imageUrl: true, category: true },
      }) : [],
      can("orders") ? prisma.orderItem.groupBy({
        by: ["productSku", "productName", "price"],
        where: { order: { ...orderScope, status: { in: ["CONFIRMED", "PROCESSING", "COMPLETED"] } } },
        _sum: { quantity: true },
      }) : [],
      can("sales-invoices") ? prisma.salesInvoice.findMany({
        where: { ...invoiceScope, status: { not: "VOID" }, createdAt: { gte: seriesStart } },
        select: { total: true, createdAt: true },
      }) : [],
      can("sales") ? prisma.salePayment.findMany({
        where: { ...paymentScope, createdAt: { gte: seriesStart } },
        select: { amount: true, createdAt: true },
      }) : [],
    ])

    const buildSeries = (kind: "week" | "month" | "year"): SeriesPoint[] => {
      const points: SeriesPoint[] = []
      const keys: string[] = []
      if (kind === "week") {
        const start = utcDate(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6)
        for (let index = 0; index < 7; index++) {
          const date = utcDate(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + index)
          keys.push(dayKey(date))
          points.push({ label: date.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }), invoiced: 0, paid: 0 })
        }
      } else if (kind === "month") {
        const start = utcDate(now.getUTCFullYear(), now.getUTCMonth(), 1)
        const days = utcDate(start.getUTCFullYear(), start.getUTCMonth() + 1, 0).getUTCDate()
        for (let day = 1; day <= days; day++) {
          const date = utcDate(start.getUTCFullYear(), start.getUTCMonth(), day)
          keys.push(dayKey(date))
          points.push({ label: String(day), invoiced: 0, paid: 0 })
        }
      } else {
        for (let index = 11; index >= 0; index--) {
          const date = utcDate(now.getUTCFullYear(), now.getUTCMonth() - index, 1)
          keys.push(monthKey(date))
          points.push({ label: date.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }), invoiced: 0, paid: 0 })
        }
      }
      const keyFor = (date: Date) => kind === "year" ? monthKey(date) : dayKey(date)
      for (const row of invoiceRows) {
        const index = keys.indexOf(keyFor(row.createdAt))
        if (index >= 0) points[index].invoiced += Number(row.total)
      }
      for (const row of paymentRows) {
        const index = keys.indexOf(keyFor(row.createdAt))
        if (index >= 0) points[index].paid += Number(row.amount)
      }
      return points
    }

    const productMap = new Map<string, { name: string; quantity: number; revenue: number }>()
    for (const group of topProductGroups) {
      const quantity = group._sum.quantity || 0
      const current = productMap.get(group.productName) || { name: group.productName, quantity: 0, revenue: 0 }
      current.quantity += quantity
      current.revenue += quantity * Number(group.price)
      productMap.set(group.productName, current)
    }
    const topProducts = [...productMap.values()]
      .filter(product => product.quantity > 0)
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 5)

    const totalSales = salesAggregate ? Number(salesAggregate._sum.total || 0) : null
    const invoiceDue = salesAggregate ? totalSales! - Number(salesAggregate._sum.paid || 0) : null

    return NextResponse.json({
      leads, opportunities, won, openOpportunities, cases,
      credit: credit ? Number(credit._sum.amount || 0) : null,
      totalSales, invoiceDue, ordersCount, pendingOrders,
      pipeline, products, recent, recentSales, lowStock, topProducts,
      series: { week: buildSeries("week"), month: buildSeries("month"), year: buildSeries("year") },
    }, { headers: { "Cache-Control": "private, no-store" } })
  } catch {
    return NextResponse.json({ error: "MySQL is unavailable. Check DATABASE_URL and run the migrations to load your workspace." }, { status: 503 })
  }
}
