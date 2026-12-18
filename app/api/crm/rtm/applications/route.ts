import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { getStaff, sameOrigin } from "@/lib/crm/session"
import { isAdmin } from "@/lib/crm/access"
import { limitedJson, RequestBodyError } from "@/lib/request-body"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function GET() {
  try {
    const staff = await getStaff()
    if (!staff || !isAdmin(staff.role)) return json({ error: "Administrator access required" }, 403)
    const applications = await prisma.agentApplication.findMany({
      where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, take: 200,
      select: { id: true, name: true, email: true, phone: true, provider: true, createdAt: true },
    })
    return json({ applications })
  } catch { return json({ error: "Applications unavailable" }, 503) }
}

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403)
    const staff = await getStaff()
    if (!staff || !isAdmin(staff.role)) return json({ error: "Administrator access required" }, 403)
    const parsed = z.object({ id: z.number().int().positive(), action: z.enum(["APPROVE", "REJECT"]) }).safeParse(await limitedJson(request, 2048))
    if (!parsed.success) return json({ error: "Invalid review" }, 400)
    const { id, action } = parsed.data
    await prisma.$transaction(async tx => {
      const application = await tx.agentApplication.findUnique({ where: { id } })
      if (!application || application.status !== "PENDING") throw new Error("ALREADY_REVIEWED")
      const claimed = await tx.agentApplication.updateMany({
        where: { id, status: "PENDING" },
        data: { status: action === "APPROVE" ? "APPROVED" : "REJECTED", reviewedById: staff.id, reviewedAt: new Date() },
      })
      if (claimed.count !== 1) throw new Error("ALREADY_REVIEWED")
      if (action === "APPROVE") {
        const role = await tx.role.upsert({ where: { name: "Sales Agent" }, update: {}, create: { name: "Sales Agent" } })
        await tx.user.create({ data: {
          email: application.email, name: application.name, phone: application.phone, password: application.passwordHash, roleId: role.id, active: true,
        } })
      }
    })
    return json({ success: true })
  } catch (error) {
    if (error instanceof RequestBodyError) return json({ error: error.message }, error.status)
    return json({ error: "Could not review application. Refresh and check whether this email already has an account." }, 409)
  }
}
