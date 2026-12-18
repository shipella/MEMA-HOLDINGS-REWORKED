import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { getStaff, sameOrigin } from "@/lib/crm/session"
import { sendMkulimaAcknowledgement } from "@/lib/crm/staff-invitation"
import { limitedJson, RequestBodyError } from "@/lib/request-body"
import { getClientIp, rateLimit } from "@/lib/rate-limit"

export const dynamic = "force-dynamic"

const statuses = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"] as const
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
const failure = () => json({ error: "Database unavailable. Check the MySQL connection and migrations, then retry." }, 503)

function scopeFor(staff: NonNullable<Awaited<ReturnType<typeof getStaff>>>) {
  return staff.managesAll
    ? { planType: "M-KULIMA" }
    : { planType: "M-KULIMA", OR: [{ ownerId: staff.id }, { ownerId: null }] }
}

async function authorized(request: Request) {
  const staff = await getStaff()
  if (!staff) return { error: json({ error: "Unauthorized" }, 401) }
  if (!staff.modules.includes("mkulima")) return { error: json({ error: "M-Kulima enquiry access required" }, 403) }
  return { staff }
}

export async function GET(request: Request) {
  try {
    const { staff, error } = await authorized(request)
    if (error) return error
    const params = new URL(request.url).searchParams
    const page = Math.max(1, Math.min(10000, Number(params.get("page")) || 1))
    const status = params.get("status")
    const query = (params.get("q") || "").trim()
    const where = {
      ...scopeFor(staff!),
      ...(status && statuses.includes(status as (typeof statuses)[number]) ? { status: status as (typeof statuses)[number] } : {}),
      ...(query ? { OR: [
        { name: { contains: query } }, { email: { contains: query } }, { phone: { contains: query } },
        { location: { contains: query } }, { packageSelected: { contains: query } },
      ] } : {}),
    }
    const select = {
      id: true, name: true, phone: true, email: true, emailSentAt: true, emailAttempts: true,
      lastEmailError: true, planType: true, packageSelected: true, location: true, status: true,
      createdAt: true, updatedAt: true, ownerId: true,
    }
    const [rows, total] = await Promise.all([
      prisma.lead.findMany({ where, select, orderBy: { createdAt: "desc" }, take: 50, skip: (page - 1) * 50 }),
      prisma.lead.count({ where }),
    ])
    return json({ rows, total, page, pageSize: 50 })
  } catch {
    return failure()
  }
}

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403)
    const { staff, error } = await authorized(request)
    if (error) return error
    if (!rateLimit(`mkulima-email:${staff!.id}:${getClientIp(request)}`, 30, 60000)) {
      return json({ error: "Too many requests. Please wait and try again." }, 429)
    }
    const input = z.object({ id: z.number().int().positive(), action: z.literal("send-email") })
      .parse(await limitedJson(request, 4096))
    const enquiry = await prisma.lead.findFirst({ where: { ...scopeFor(staff!), id: input.id } })
    if (!enquiry) return json({ error: "M-Kulima enquiry not found." }, 404)
    if (!enquiry.email) return json({ error: "No email address is recorded for this enquiry." }, 409)

    const sent = await sendMkulimaAcknowledgement(enquiry.email, enquiry.name).catch(() => false)
    const updated = await prisma.lead.update({
      where: { id: enquiry.id },
      data: {
        emailAttempts: { increment: 1 },
        ...(sent ? { emailSentAt: new Date(), lastEmailError: null, processedBy: staff!.id } : {
          lastEmailError: process.env.SMTP_HOST && process.env.SMTP_FROM ? "Email delivery failed" : "Email not configured",
        }),
      },
      select: { id: true, emailSentAt: true, emailAttempts: true, lastEmailError: true },
    })
    if (!sent) return json({ error: "Email could not be sent. Check the SMTP settings and try again.", enquiry: updated }, 502)
    return json({ sent: true, enquiry: updated })
  } catch (e) {
    if (e instanceof z.ZodError) return json({ error: e.issues[0].message }, 400)
    if (e instanceof SyntaxError) return json({ error: "Invalid request" }, 400)
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return failure()
  }
}

export async function PATCH(request: Request) {
  try {
    if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403)
    const { staff, error } = await authorized(request)
    if (error) return error
    const input = z.object({ id: z.number().int().positive(), status: z.enum(statuses) })
      .parse(await limitedJson(request, 4096))
    const result = await prisma.lead.updateMany({
      where: { ...scopeFor(staff!), id: input.id }, data: { status: input.status, processedBy: staff!.id },
    })
    if (!result.count) return json({ error: "M-Kulima enquiry not found." }, 404)
    return json({ saved: true })
  } catch (e) {
    if (e instanceof z.ZodError) return json({ error: e.issues[0].message }, 400)
    if (e instanceof SyntaxError) return json({ error: "Invalid request" }, 400)
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return failure()
  }
}
