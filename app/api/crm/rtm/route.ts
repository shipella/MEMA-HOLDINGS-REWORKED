import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { getStaff, sameOrigin } from "@/lib/crm/session"
import { limitedJson, RequestBodyError } from "@/lib/request-body"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
const failure = () => json({ error: "Database unavailable. Check the MySQL connection and migrations, then retry." }, 503)

async function authorized() {
  const staff = await getStaff()
  if (!staff) return { error: json({ error: "Unauthorized" }, 401) }
  if (!staff.modules.includes("rtm")) return { error: json({ error: "RTM field force access required" }, 403) }
  return { staff }
}

export async function GET(request: Request) {
  try {
    const { staff, error } = await authorized()
    if (error) return error
    const params = new URL(request.url).searchParams
    const visitIdParam = params.get("visitId")
    if (visitIdParam) {
      const visitId = Number(visitIdParam)
      if (!Number.isInteger(visitId) || visitId <= 0) return json({ error: "Invalid visit id" }, 400)
      const visit = await prisma.visit.findUnique({
        where: { id: visitId },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          outlet: { select: { id: true, name: true, type: true, phone: true, city: true, region: true, address: true, merchantCode: true, tillNumber: true, lat: true, lng: true } },
          photos: { select: { id: true, contentType: true, createdAt: true }, orderBy: { id: "asc" } },
        },
      })
      if (!visit) return json({ error: "Visit not found" }, 404)
      if (!staff!.managesAll && visit.userId !== staff!.id) return json({ error: "Visit not found" }, 404)
      return json({ visit })
    }
    const q = (params.get("q") || "").trim()
    const today = new Date()
    const startOfToday = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
    const [outlets, visits, attendance, users] = await Promise.all([
      prisma.outlet.findMany({
        where: {
          ...(staff!.managesAll ? {} : { assignedUserId: staff!.id }),
          ...(q ? { OR: [{ name: { contains: q } }, { phone: { contains: q } }, { merchantCode: { contains: q } }, { city: { contains: q } }] } : {}),
        },
        include: {
          assignedUser: { select: { id: true, name: true } }, territory: { select: { id: true, name: true } },
          visits: { orderBy: { checkInAt: "desc" }, take: 1, select: { checkInAt: true, productLine: true, outcome: true, user: { select: { name: true } } } },
        },
        orderBy: { name: "asc" }, take: 200,
      }),
      prisma.visit.findMany({
        where: staff!.managesAll ? {} : { userId: staff!.id },
        include: {
          user: { select: { id: true, name: true } }, outlet: { select: { id: true, name: true } },
          photos: { select: { id: true, contentType: true }, orderBy: { id: "asc" } },
        },
        orderBy: { checkInAt: "desc" }, take: 100,
      }),
      prisma.attendanceDay.findMany({
        where: { date: startOfToday, ...(staff!.managesAll ? {} : { userId: staff!.id }) },
        include: { user: { select: { id: true, name: true } } },
        take: 200,
      }),
      staff!.managesAll
        ? prisma.user.findMany({ where: { active: true }, select: { id: true, name: true, email: true }, orderBy: { name: "asc" }, take: 300 })
        : Promise.resolve([{ id: staff!.id, name: staff!.name, email: staff!.email }]),
    ])
    const territories = await prisma.territory.findMany({ orderBy: { name: "asc" }, take: 100 })
    return json({ outlets, visits, attendance, users, territories })
  } catch {
    return failure()
  }
}

const outletInput = z.object({
  name: z.string().trim().min(2).max(200),
  type: z.string().trim().max(40).default("SHOP"),
  phone: z.string().trim().max(40).optional(),
  region: z.string().trim().max(120).optional(),
  city: z.string().trim().max(120).optional(),
  address: z.string().trim().max(500).optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  merchantCode: z.string().trim().max(40).optional(),
  tillNumber: z.string().trim().max(40).optional(),
  assignedUserId: z.number().int().positive().nullable().optional(),
  territoryId: z.number().int().positive().nullable().optional(),
})

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403)
    const { staff, error } = await authorized()
    if (error) return error
    const input = outletInput.parse(await limitedJson(request, 8192))
    const outlet = await prisma.outlet.create({
      data: {
        name: input.name, type: input.type,
        phone: input.phone || null, region: input.region || null, city: input.city || null,
        address: input.address || null, lat: input.lat ?? null, lng: input.lng ?? null,
        merchantCode: input.merchantCode || null, tillNumber: input.tillNumber || null,
        assignedUserId: input.assignedUserId ?? (staff!.managesAll ? null : staff!.id),
        territoryId: input.territoryId ?? null,
        source: "CRM",
      },
    })
    return json({ outlet }, 201)
  } catch (e) {
    if (e instanceof z.ZodError) return json({ error: e.issues[0].message }, 400)
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return failure()
  }
}
