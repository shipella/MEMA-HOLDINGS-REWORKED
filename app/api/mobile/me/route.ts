import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getMobileUser, publicUser } from "@/lib/mobile/auth"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function GET(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    const now = new Date()
    const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    const [targets, attendance] = await Promise.all([
      prisma.target.findMany({
        where: { userId: staff.id, year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 },
        select: { category: true, month: true, year: true, target: true, achieved: true },
      }),
      prisma.attendanceDay.findUnique({ where: { userId_date: { userId: staff.id, date: startOfDay } } }),
    ])
    return json({
      user: publicUser(staff),
      targets: targets.map(t => ({ category: t.category, month: t.month, year: t.year, target: Number(t.target), achieved: Number(t.achieved) })),
      today: { checkedIn: Boolean(attendance?.checkInAt), checkInAt: attendance?.checkInAt ?? null, checkedOut: Boolean(attendance?.checkOutAt) },
    })
  } catch {
    return json({ error: "Database unavailable" }, 503)
  }
}
