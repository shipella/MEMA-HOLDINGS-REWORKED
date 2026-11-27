import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { prisma } from "@/lib/db"
import { verifyToken, COOKIE_NAME } from "@/lib/auth"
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
    const cookieStore = await cookies()
    const token = cookieStore.get(COOKIE_NAME)?.value
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const payload = await verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const leads = await prisma.lead.findMany({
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
    if (!rateLimit(`leads:${getClientIp(request)}`, 20, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    }

    const formData = await request.formData()
    const rawName = formData.get("name") as string | null
    const rawPhone = formData.get("phone") as string | null
    const rawPlanType = formData.get("planType") as string | null
    const packageSelected = formData.get("packageSelected") as string | null
    const rawLocation = formData.get("location") as string | null
    const gpsLocation = formData.get("gpsLocation") as string | null
    const contract = formData.get("contract") as File | null

    const name = (rawName ?? "").trim().slice(0, 120)
    const planType = (rawPlanType ?? "").trim()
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

    if (contract && contract.size > 0) {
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
        gpsLocation: gpsLocation?.toString().trim().slice(0, 200) || null,
        signedContract,
        contractMimeType,
      },
    })

    return NextResponse.json(lead)
  } catch (e) {
    console.error("Error creating lead:", logErrorInfo(e))
    return NextResponse.json({ error: "Failed to create lead" }, { status: 500 })
  }
}
