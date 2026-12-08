import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getStaff, sameOrigin } from "@/lib/crm/session"
import { limitedForm, RequestBodyError } from "@/lib/request-body"
import { enquirySchema } from "@/lib/crm/validation"
import { sendMkulimaAcknowledgement } from "@/lib/crm/staff-invitation"
import { validateMpesaPhone } from "@/lib/store/cart"
import {
  getClientIp,
  logErrorInfo,
  rateLimit,
} from "@/lib/rate-limit"

const MAX_CONTRACT_BYTES = 5 * 1024 * 1024
const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
])
const PLAN_TOKENS = [
  "FWA",
  "M2M",
  "LIPA",
  "MKULIMA",
  "M-KULIMA",
  "FIBRE",
  "FIBER",
  "FTTX",
  "DEDICATED",
  "SME",
]

function validPlanType(v: string): boolean {
  const u = v.trim().toUpperCase()
  return PLAN_TOKENS.some((t) => u.includes(t))
}

function hasValidMagic(bytes: Buffer, mime: string): boolean {
  if (mime === "application/pdf")
    return bytes.length >= 4 && bytes.toString("ascii", 0, 4) === "%PDF"
  if (mime === "image/jpeg")
    return (
      bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    )
  if (mime === "image/png")
    return (
      bytes.length >= 4 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    )
  return false
}

export async function GET() {
  try {
    const staff = await getStaff()
    if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (!staff.modules.includes("leads")) return NextResponse.json({ error: "Lead access required" }, { status: 403 })
    const leads = await prisma.lead.findMany({
      where: staff.managesAll ? {} : { ownerId: staff.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        phone: true,
        planType: true,
        packageSelected: true,
        location: true,
        gpsLocation: true,
        contractMimeType: true,
        email: true,
        emailSentAt: true,
        emailAttempts: true,
        lastEmailError: true,
        status: true,
        opportunityId: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
        // NOTE: signedContract (base64 blob) intentionally omitted from list
      },
    })
    return NextResponse.json(leads)
  } catch (e) {
    console.error("Error fetching leads:", logErrorInfo(e))
    return NextResponse.json({ error: "Failed to fetch leads" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 })
    if (!rateLimit(`leads:${getClientIp(request)}`, 20, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    }

    const formData = await limitedForm(request, 8 * 1024 * 1024)
    const text = (name: string) => {
      const value = formData.get(name)
      return typeof value === "string" ? value : ""
    }
    const rawName = text("name")
    const rawPhone = text("phone")
    const rawPlanType = text("planType")
    const rawEmail = text("email")
    const packageSelected = text("packageSelected")
    const rawLocation = text("location")
    const gpsLocation = text("gpsLocation")
    const contract = formData.get("contract")

    const validated = enquirySchema.safeParse({
      name: rawName, phone: rawPhone, planType: rawPlanType, email: rawEmail || "",
      packageSelected: packageSelected || "", location: rawLocation || "",
    })
    if (!validated.success) return NextResponse.json({ error: validated.error.issues[0].message }, { status: 400 })
    const staff = await getStaff()
    if (staff && !staff.modules.includes("leads")) return NextResponse.json({ error: "Lead access required" }, { status: 403 })
    const name = validated.data.name
    const planType = (rawPlanType ?? "").trim()
    const email = validated.data.email?.trim().toLowerCase() || null
    const isKulima = planType.toUpperCase() === "M-KULIMA"
    if (isKulima && !email) {
      return NextResponse.json({ error: "Enter your email address so M-Kulima can reply to your enquiry." }, { status: 400 })
    }
    const location = (rawLocation ?? "").trim().slice(0, 500)

    if (!name || !rawPhone?.trim() || !planType) {
      return NextResponse.json(
        { error: "Name, phone, and plan type are required" },
        { status: 400 }
      )
    }
    if (!validPlanType(planType)) {
      return NextResponse.json({ error: "Invalid plan type" }, { status: 400 })
    }

    const phoneCheck = validateMpesaPhone(rawPhone)
    if (!phoneCheck.valid || !phoneCheck.normalized) {
      return NextResponse.json(
        { error: phoneCheck.error ?? "Invalid phone" },
        { status: 400 }
      )
    }
    const phone = phoneCheck.normalized

    let signedContract: string | null = null
    let contractMimeType: string | null = null

    if (contract instanceof File && contract.size > 0) {
      if (!staff) return NextResponse.json({ error: "Sign in to upload private contracts" }, { status: 401 })
      if (contract.size > MAX_CONTRACT_BYTES) {
        return NextResponse.json(
          { error: "Contract file too large (max 5MB)" },
          { status: 400 }
        )
      }
      if (!ALLOWED_MIME.has(contract.type)) {
        return NextResponse.json(
          { error: "Contract must be PDF, JPEG or PNG" },
          { status: 400 }
        )
      }
      const bytes = await contract.arrayBuffer()
      const buffer = Buffer.from(bytes)
      if (!hasValidMagic(buffer, contract.type)) {
        return NextResponse.json(
          { error: "Contract file content does not match its type" },
          { status: 400 }
        )
      }
      signedContract = buffer.toString("base64")
      contractMimeType = contract.type
    }

    const lead = await prisma.lead.create({
      data: {
        name,
        phone,
        planType: planType.slice(0, 60),
        packageSelected: packageSelected?.trim().slice(0, 200) || null,
        location: location || null,
        gpsLocation: gpsLocation.trim().slice(0, 200) || null,
        signedContract,
        contractMimeType,
        email,
        ownerId: staff?.id || null,
      },
      select: { id: true, name: true, status: true },
    })

    if (isKulima && email) {
      const sent = await sendMkulimaAcknowledgement(email, name).catch(() => false)
      await prisma.lead.update({
        where: { id: lead.id },
        data: {
          emailAttempts: { increment: 1 },
          ...(sent ? { emailSentAt: new Date(), lastEmailError: null } : {
            lastEmailError: process.env.SMTP_HOST && process.env.SMTP_FROM ? "Email delivery failed" : "Email not configured",
          }),
        },
      }).catch(() => {})
    }

    return NextResponse.json(lead)
  } catch (e) {
    if (e instanceof RequestBodyError) return NextResponse.json({ error: e.message }, { status: e.status })
    console.error("Error creating lead:", logErrorInfo(e))
    return NextResponse.json({ error: "We couldn’t save your enquiry. Please call +255 753 221 868 or try again later." }, { status: 503 })
  }
}
