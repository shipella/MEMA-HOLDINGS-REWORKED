import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getMobileUser } from "@/lib/mobile/auth"
import { targetRating } from "@/lib/rtm/target-rating"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function GET(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    const now = new Date()
    const month = now.getUTCMonth() + 1, year = now.getUTCFullYear()
    const agents = await prisma.user.findMany({
      where: { active: true, role: { name: "Sales Agent" } },
      select: { id: true, name: true, targets: { where: { month, year }, select: { target: true, achieved: true } } },
      take: 1000,
    })
    const rows = agents.map(a => ({
      id: a.id, name: a.name, isYou: a.id === staff.id,
      ...targetRating(a.targets.map(t => ({ target: Number(t.target), achieved: Number(t.achieved) }))),
    })).filter(a => a.total > 0).sort((a, b) => (b.percent ?? 0) - (a.percent ?? 0) || a.id - b.id)
    // Equal attainment receives the same rank.
    const entries = rows.map(row => ({ ...row, rank: rows.findIndex(r => r.percent === row.percent) + 1 }))
    return json({ month, year, entries, basis: "CRM-recorded monthly targets. One star per completed 20% of average capped category attainment." })
  } catch { return json({ error: "Leaderboard unavailable. Please retry." }, 503) }
}
