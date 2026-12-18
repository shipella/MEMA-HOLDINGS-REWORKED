import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getMobileUser } from "@/lib/mobile/auth"
import { outletSelect } from "@/lib/mobile/outlet"
import { visitedByOtherMap } from "@/lib/mobile/visited"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function GET(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    const param = new URL(request.url).searchParams.get("date")
    const valid = param && /^\d{4}-\d{2}-\d{2}$/.test(param)
    const now = new Date()
    const date = valid ? new Date(`${param}T00:00:00.000Z`) : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    const nextDay = new Date(date.getTime() + 24 * 60 * 60 * 1000)
    const assigned = await prisma.outlet.count({ where: { assignedUserId: staff.id, status: "ACTIVE" } })
    const [attendance, outlets, visits, ledger] = await Promise.all([
      prisma.attendanceDay.findUnique({ where: { userId_date: { userId: staff.id, date } } }),
      prisma.outlet.findMany({
        where: { status: "ACTIVE", ...(assigned > 0 ? { assignedUserId: staff.id } : {}) },
        select: outletSelect, orderBy: { name: "asc" }, take: 200,
      }),
      prisma.visit.findMany({
        where: { userId: staff.id, checkInAt: { gte: date, lt: nextDay } },
        orderBy: { checkInAt: "asc" }, take: 200,
      }),
      prisma.commissionLedger.groupBy({
        by: ["line"],
        where: { userId: staff.id, periodYear: date.getUTCFullYear(), periodMonth: date.getUTCMonth() + 1 },
        _sum: { amount: true },
      }),
    ])
    const visitedOther = await visitedByOtherMap(outlets.map(o => o.id), staff.id)
    const earningsMonth: Record<string, number> = { FWA: 0, SME: 0, LIPA: 0, total: 0 }
    for (const row of ledger) {
      const amount = Number(row._sum.amount || 0)
      if (row.line in earningsMonth) earningsMonth[row.line] += amount
      earningsMonth.total += amount
    }
    return json({
      attendance: attendance ? {
        checkedInAt: attendance.checkInAt, checkedOutAt: attendance.checkOutAt,
        checkInLat: attendance.checkInLat, checkInLng: attendance.checkInLng, selfieTaken: attendance.selfieTaken,
      } : null,
      outlets: outlets.map(o => ({ ...o, priority: "NORMAL", visitedByOtherAgent: (typeof o.id === "number" ? visitedOther.get(o.id) : undefined) ?? null })),
      visits: visits.map(v => ({
        syncId: v.syncId, outletId: v.outletId, checkInAt: v.checkInAt, checkOutAt: v.checkOutAt,
        outcome: v.outcome, productLine: v.productLine, packageName: v.packageName,
        saleAmount: v.saleAmount === null ? null : Number(v.saleAmount), notes: v.notes,
      })),
      earningsMonth,
    })
  } catch {
    return json({ error: "Database unavailable" }, 503)
  }
}
