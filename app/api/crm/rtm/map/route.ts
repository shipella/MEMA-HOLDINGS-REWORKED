import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getStaff } from "@/lib/crm/session"
import { canSeeAllAgents } from "@/lib/crm/access"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
const failure = () => json({ error: "Database unavailable. Check the MySQL connection and migrations, then retry." }, 503)

function eatDateParam(value: string | null): string {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const eatNow = new Date(Date.now() + 3 * 60 * 60 * 1000)
  return eatNow.toISOString().slice(0, 10)
}

export async function GET(request: Request) {
  try {
    const staff = await getStaff()
    if (!staff) return json({ error: "Unauthorized" }, 401)
    if (!staff.modules.includes("rtm")) return json({ error: "RTM field force access required" }, 403)

    const date = eatDateParam(new URL(request.url).searchParams.get("date"))
    const start = new Date(`${date}T00:00:00+03:00`)
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000)
    const seeAll = canSeeAllAgents(staff.role)

    const users = await prisma.user.findMany({
      where: { active: true, role:{name:"Sales Agent"}, ...(seeAll ? {} : { id: staff.id }) },
      select: { id: true, name: true, role: { select: { name: true } }, profilePhoto: { select: { userId: true } } },
      orderBy: { name: "asc" },
      take: 100,
    })

    const agents = []
    for (const user of users) {
      const [attendance, visits, pings] = await Promise.all([
        prisma.attendanceDay.findUnique({ where: { userId_date: { userId: user.id, date: new Date(`${date}T00:00:00.000Z`) } } }).catch(() => null),
        prisma.visit.findMany({
          where: { userId: user.id, checkInAt: { gte: start, lt: end } },
          select: {
            id: true, outletId: true, outcome: true, productLine: true, packageName: true,
            saleAmount: true, checkInAt: true, checkOutAt: true, lat: true, lng: true,
            outlet: { select: { id: true, name: true, lat: true, lng: true } },
          },
          orderBy: { checkInAt: "asc" },
          take: 200,
        }).catch(() => []),
        prisma.gpsPing.findMany({
          where: { userId: user.id, capturedAt: { gte: start, lt: end } },
          select: { lat: true, lng: true, capturedAt: true },
          orderBy: { capturedAt: "desc" },
          take: 1,
        }).catch(() => []),
      ])
      const last = pings[0]
      const salesTotal = visits.reduce((sum, v) => sum + (v.saleAmount === null ? 0 : Number(v.saleAmount)), 0)
      agents.push({
        userId: user.id,
        name: user.name,
        role: user.role.name,
        hasPhoto: Boolean(user.profilePhoto),
        online: last ? Date.now() - last.capturedAt.getTime() < 15 * 60 * 1000 : false,
        lastPing: last ? { lat: last.lat, lng: last.lng, at: last.capturedAt } : null,
        attendance: attendance ? { checkInAt: attendance.checkInAt, checkOutAt: attendance.checkOutAt, selfieTaken: attendance.selfieTaken } : null,
        visitsToday: visits.map(v => ({
          id: v.id, outletId: v.outletId, outletName: v.outlet?.name ?? "Unknown outlet",
          lat: v.lat ?? v.outlet?.lat ?? null, lng: v.lng ?? v.outlet?.lng ?? null,
          outcome: v.outcome, productLine: v.productLine, packageName: v.packageName,
          saleAmount: v.saleAmount === null ? null : Number(v.saleAmount),
          checkInAt: v.checkInAt, checkOutAt: v.checkOutAt,
        })),
        salesToday: salesTotal,
      })
    }

    const outlets = await prisma.outlet.findMany({
      where: { status: "ACTIVE", lat: { not: null }, lng: { not: null }, ...(seeAll ? {} : { assignedUserId: staff.id }) },
      select: { id: true, name: true, type: true, city: true, lat: true, lng: true },
      take: 500,
    }).catch(() => [])

    const latestVisits = outlets.length ? await prisma.visit.findMany({
      where: { outletId: { in: outlets.map(o => o.id) } },
      orderBy: { checkInAt: "desc" },
      select: { outletId: true, checkInAt: true, productLine: true, outcome: true, user: { select: { name: true } } },
      take: 2000,
    }).catch(() => []) : []
    const lastByOutlet = new Map<number, { at: Date; by: string; productLine: string; outcome: string }>()
    for (const v of latestVisits) {
      if (v.outletId !== null && !lastByOutlet.has(v.outletId)) {
        lastByOutlet.set(v.outletId, { at: v.checkInAt, by: v.user.name, productLine: v.productLine, outcome: v.outcome })
      }
    }
    const outletsOut = outlets.map(o => ({ ...o, lastVisit: lastByOutlet.get(o.id) ?? null }))

    return json({ date, seeAll, agents, outlets: outletsOut })
  } catch {
    return failure()
  }
}
