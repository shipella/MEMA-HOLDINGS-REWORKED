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
    const q = (new URL(request.url).searchParams.get("q") || "").trim()
    const assigned = await prisma.outlet.count({ where: { assignedUserId: staff.id, status: "ACTIVE" } })
    const where: Record<string, unknown> = {
      status: "ACTIVE",
      ...(assigned > 0 ? { assignedUserId: staff.id } : {}),
      ...(q ? { OR: [
        { name: { contains: q } }, { phone: { contains: q } }, { merchantCode: { contains: q } },
        { city: { contains: q } }, { region: { contains: q } },
      ] } : {}),
    }
    const outlets = await prisma.outlet.findMany({ where: where as never, select: outletSelect, orderBy: { name: "asc" }, take: 300 })
    const visited = await visitedByOtherMap(outlets.map(o => o.id), staff.id)
    return json({ outlets: outlets.map(o => ({ ...o, priority: "NORMAL", visitedByOtherAgent: visited.get(o.id) ?? null })) })
  } catch {
    return json({ error: "Database unavailable" }, 503)
  }
}
