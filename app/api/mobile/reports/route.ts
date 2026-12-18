import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getMobileUser } from "@/lib/mobile/auth"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function GET(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    const [visits, merchants] = await Promise.all([
      prisma.visit.findMany({
        where: { userId: staff.id }, orderBy: { checkInAt: "desc" }, take: 300,
        select: { syncId: true, productLine: true, outcome: true, checkInAt: true, saleAmount: true, outlet: { select: { name: true } }, photos: { select: { id: true } } },
      }),
      prisma.lipaQualifiedMerchant.findMany({
        where: { userId: staff.id }, orderBy: { createdAt: "desc" }, take: 300,
        select: { id: true, merchantCode: true, qualified: true, isHvc: true, createdAt: true,
          batch: { select: { id: true, fileName: true, weekStart: true, weekEnd: true, status: true } } },
      }),
    ])
    return json({ visits, merchants, limit: 300 })
  } catch { return json({ error: "Reports unavailable. Please retry." }, 503) }
}
