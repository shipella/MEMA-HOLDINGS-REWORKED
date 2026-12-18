import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getStaff, sameOrigin } from "@/lib/crm/session"
import { leadInput, opportunityInput, caseInput, invoiceInput, creditInput, accountInput, knowledgeInput } from "@/lib/crm/validation"
import { isAdmin, isModule } from "@/lib/crm/access"
import { CommerceError, commerceError } from "@/lib/commerce/server"
import { limitedForm, MAX_FILE_BYTES, removeUpload, storePdfUpload } from "@/lib/commerce/uploads"
import { rateLimit, getClientIp } from "@/lib/rate-limit"
import { z } from "zod"

export const dynamic = "force-dynamic"
type Context = { params: Promise<{ resource: string }> }
const failure = () => NextResponse.json({ error: "Database unavailable. Check the MySQL connection and migrations, then retry." }, { status: 503 })
const denied = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 })
const forbidden = () => NextResponse.json({ error: "You do not have access to this CRM section." }, { status: 403 })
const leadSelect = { id: true, name: true, phone: true, email: true, emailSentAt: true, emailAttempts: true, lastEmailError: true, planType: true, packageSelected: true, location: true, status: true, createdAt: true, ownerId: true }

export async function GET(request: Request, context: Context) {
  try {
    const staff = await getStaff()
    if (!staff) return denied()
    const { resource } = await context.params
    if (isModule(resource) && !staff.modules.includes(resource)) return forbidden()
    const owner = staff.managesAll ? {} : { ownerId: staff.id }
    const related = staff.managesAll ? {} : { lead: { ownerId: staff.id } }
    const page = Math.max(1, Math.min(10000, Number(new URL(request.url).searchParams.get("page")) || 1))
    const paging = { take: 50, skip: (page - 1) * 50, orderBy: { createdAt: "desc" as const } }
    let rows: unknown[], total: number
    switch (resource) {
      case "leads":
        [rows, total] = await Promise.all([prisma.lead.findMany({ ...paging, where: owner, select: leadSelect }), prisma.lead.count({ where: owner })]); break
      case "opportunities":
        [rows, total] = await Promise.all([prisma.opportunity.findMany({ ...paging, where: owner }), prisma.opportunity.count({ where: owner })]); break
      case "cases":
        [rows, total] = await Promise.all([prisma.case.findMany({ ...paging, where: owner }), prisma.case.count({ where: owner })]); break
      case "invoice":
        [rows, total] = await Promise.all([prisma.invoice.findMany({ ...paging, where: related }), prisma.invoice.count({ where: related })]); break
      case "credit":
        [rows, total] = await Promise.all([prisma.credit.findMany({ ...paging, where: owner, include: { lead: { select: { name: true } } } }), prisma.credit.count({ where: owner })]); break
      case "accounts":
        [rows, total] = await Promise.all([prisma.vAccount.findMany({ ...paging, where: related, include: { lead: { select: { name: true, phone: true } } } }), prisma.vAccount.count({ where: related })]); break
      case "knowledge": {
        const articles = await prisma.knowledgeBase.findMany({ ...paging, select: {
          id: true, title: true, category: true, description: true, fileUrl: true, fileName: true, storageKey: true, createdAt: true,
        } })
        rows = articles.map(({ storageKey, ...article }) => ({
          ...article, fileUrl: storageKey ? `/api/crm/knowledge/${article.id}/pdf` : article.fileUrl,
        }))
        total = await prisma.knowledgeBase.count()
        break
      }
      default: return NextResponse.json({ error: "Unknown resource" }, { status: 404 })
    }
    return NextResponse.json({ rows, total, page, pageSize: 50 }, { headers: { "Cache-Control": "private, no-store" } })
  } catch { return failure() }
}
export async function POST(request: Request, context: Context) {
  try {
    if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 })
    const staff = await getStaff()
    if (!staff) return denied()
    if (!rateLimit(`crm:${staff.id}:${getClientIp(request)}`, 60, 60000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    const { resource } = await context.params
    if (isModule(resource) && !staff.modules.includes(resource)) return forbidden()
    if (resource === "knowledge") {
      if (!isAdmin(staff.role)) return forbidden()
      try {
        const form = await limitedForm(request, MAX_FILE_BYTES + 16384)
        const metadata = knowledgeInput.parse(Object.fromEntries(form))
        const file = form.get("pdf")
        if (!(file instanceof File)) throw new CommerceError("Choose a PDF document.")
        const upload = await storePdfUpload(file)
        try {
          const article = await prisma.knowledgeBase.create({
            data: { ...metadata, fileName: upload.originalName, fileMimeType: upload.mime, storageKey: upload.storageKey },
            select: { id: true },
          })
          return NextResponse.json(article, { status: 201 })
        } catch (error) {
          await removeUpload(upload.storageKey)
          throw error
        }
      } catch (error) { return commerceError(error) }
    }
    const body = await request.json()
    let row: unknown
    // Financial/account records must belong to a visible lead, never a guessed foreign key.
    if (["invoice", "credit", "accounts"].includes(resource)) {
      const id = Number(body.leadId)
      if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Select a valid lead ID" }, { status: 400 })
      const lead = await prisma.lead.findFirst({ where: { id, ...(staff.managesAll ? {} : { ownerId: staff.id }) }, select: { id: true } })
      if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 })
    }
    switch (resource) {
      case "leads": row = await prisma.lead.create({ data: { ...leadInput.parse(body), ownerId: staff.id }, select: leadSelect }); break
      case "opportunities": row = await prisma.opportunity.create({ data: { ...opportunityInput.parse(body), ownerId: staff.id } }); break
      case "cases": row = await prisma.case.create({ data: { ...caseInput.parse(body), ownerId: staff.id, uploadedById: staff.id } }); break
      case "invoice": {
        const input = invoiceInput.parse(body)
        const lead = await prisma.lead.findUniqueOrThrow({ where: { id: input.leadId }, select: { name: true, phone: true } })
        row = await prisma.invoice.create({ data: { ...input, ...lead, invoiceNumber: `INV-${Date.now()}-${crypto.randomUUID().slice(0, 6)}` } }); break
      }
      case "credit": row = await prisma.credit.create({ data: { ...creditInput.parse(body), ownerId: staff.id } }); break
      case "accounts": row = await prisma.vAccount.create({ data: accountInput.parse(body) }); break
      default: return NextResponse.json({ error: "Unknown resource" }, { status: 404 })
    }
    return NextResponse.json(row, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0].message }, { status: 400 })
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
    if ((error as { code?: string }).code === "P2002") return NextResponse.json({ error: "That record already exists." }, { status: 409 })
    return failure()
  }
}
export async function PATCH(request: Request, context: Context) {
  try {
    if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 })
    const staff = await getStaff()
    if (!staff) return denied()
    const { resource } = await context.params
    if (isModule(resource) && !staff.modules.includes(resource)) return forbidden()
    const body = await request.json()
    const id = z.number().int().positive().parse(body.id)
    const statuses = resource === "leads" ? ["NEW","CONTACTED","QUALIFIED","PROPOSAL","NEGOTIATION","WON","LOST"] : resource === "opportunities" ? ["NEW","ASSIGNED","IN_PROGRESS","WON","LOST"] : resource === "cases" ? ["OPEN","IN_PROGRESS","RESOLVED","CLOSED"] : []
    if (!statuses.includes(body.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 })
    const where = { id, ...(staff.managesAll ? {} : { ownerId: staff.id }) }
    // updateMany applies the authorization predicate atomically.
    let result
    if (resource === "leads") result = await prisma.lead.updateMany({ where, data: { status: body.status, processedBy: staff.id } })
    else if (resource === "opportunities") result = await prisma.opportunity.updateMany({ where, data: { status: body.status } })
    else result = await prisma.case.updateMany({ where, data: { status: body.status } })
    return result.count ? NextResponse.json({ saved: true }) : NextResponse.json({ error: "Record not found" }, { status: 404 })
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError) return NextResponse.json({ error: "Invalid update" }, { status: 400 })
    return failure()
  }
}
