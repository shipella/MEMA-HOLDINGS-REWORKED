import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { prisma } from "@/lib/db"
import { verifyToken, COOKIE_NAME } from "@/lib/auth"
import { validateMpesaPhone } from "@/lib/store/cart"
import { getClientIp, logErrorInfo, rateLimit } from "@/lib/rate-limit"
import { ProductType, OpportunityStatus } from "@prisma/client"

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const productType = searchParams.get("productType")

    const where: Record<string, unknown> = {}
    if (status && Object.values(OpportunityStatus).includes(status as OpportunityStatus)) {
      where.status = status
    }
    if (productType && Object.values(ProductType).includes(productType as ProductType)) {
      where.productType = productType
    }

    const list = await prisma.opportunity.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: { owner: { select: { id: true, name: true, email: true } } },
    })
    return NextResponse.json(list)
  } catch (e) {
    console.error("Opportunities list error:", logErrorInfo(e))
    return NextResponse.json({ error: "Failed to list opportunities" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    // TODO(role): restrict bulk PII export to admin role when role helper
    // lands in lib/auth; until then all authenticated owners are scoped to
    // their own records. Audit-log PII access (masked phone) here.
    if (!rateLimit(`opportunities:${getClientIp(request)}`, 20, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    }
    const cookieStore = await cookies()
    const token = cookieStore.get(COOKIE_NAME)?.value
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    const payload = await verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : ""
    const rawPhone = typeof body.phone === "string" ? body.phone.trim().slice(0, 30) : ""
    const productType = body.productType as ProductType | undefined
    if (!name || !rawPhone) {
      return NextResponse.json(
        { error: "Name and phone required" },
        { status: 400 }
      )
    }
    const phoneCheck = validateMpesaPhone(rawPhone)
    if (!phoneCheck.valid || !phoneCheck.normalized) {
      return NextResponse.json(
        { error: phoneCheck.error ?? "Invalid phone" },
        { status: 400 }
      )
    }
    const phone = phoneCheck.normalized
    if (!productType || !Object.values(ProductType).includes(productType)) {
      return NextResponse.json(
        { error: "Valid productType required (FWA, M2M, LIPA, MKULIMA)" },
        { status: 400 }
      )
    }
    const str = (v: unknown, cap: number): string | null => {
      if (typeof v !== "string") return null
      const t = v.trim().slice(0, cap)
      return t === "" ? null : t
    }

    const opportunity = await prisma.opportunity.create({
      data: {
        name,
        phone,
        productType,
        businessType: str(body.businessType, 120),
        district: str(body.district, 120),
        region: str(body.region, 120),
        farmerType: str(body.farmerType, 120),
        cropType: str(body.cropType, 120),
        estimatedVolume: str(body.estimatedVolume, 120),
        farmLocation: str(body.farmLocation, 500),
        status: "NEW",
        ownerId: payload.userId,
      },
    })
    return NextResponse.json(opportunity)
  } catch (e) {
    console.error("Opportunity create error:", logErrorInfo(e))
    return NextResponse.json({ error: "Failed to create opportunity" }, { status: 500 })
  }
}
