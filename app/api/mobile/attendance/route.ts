import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { getMobileUser } from "@/lib/mobile/auth"
import { limitedJson, RequestBodyError } from "@/lib/request-body"
import { rateLimit, getClientIp } from "@/lib/rate-limit"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

const input = z.object({
  action: z.enum(["in", "out"]),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  accuracy: z.number().min(0).max(100000).nullable().optional(),
  selfieTaken: z.boolean().optional(),
})

export async function POST(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    if (!rateLimit(`mobile-attendance:${staff.id}:${getClientIp(request)}`, 60, 60000)) return json({ error: "Too many requests" }, 429)
    const parsed = input.safeParse(await limitedJson(request, 4096))
    if (!parsed.success) return json({ error: "Invalid attendance payload" }, 400)
    const { action, lat, lng, selfieTaken } = parsed.data
    const now = new Date()
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    const existing = await prisma.attendanceDay.findUnique({ where: { userId_date: { userId: staff.id, date } } })
    const data = action === "in"
      ? { checkInAt: existing?.checkInAt ?? now, checkInLat: lat ?? null, checkInLng: lng ?? null, selfieTaken: selfieTaken ?? existing?.selfieTaken ?? false }
      : { checkOutAt: now, checkOutLat: lat ?? null, checkOutLng: lng ?? null }
    const attendance = await prisma.attendanceDay.upsert({
      where: { userId_date: { userId: staff.id, date } },
      create: { userId: staff.id, date, ...data },
      update: data,
    })
    return json({ attendance })
  } catch (e) {
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return json({ error: "Database unavailable" }, 503)
  }
}
