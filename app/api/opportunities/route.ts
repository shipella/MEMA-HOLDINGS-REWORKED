import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { prisma } from "@/lib/db"
import { verifyToken, COOKIE_NAME } from "@/lib/auth"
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
    console.error("Opportunities list error:", e)
    return NextResponse.json({ error: "Failed to list opportunities" }, { status: 500 })
  }
}

export async function POST(request: Request) {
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

    const body = await request.json()
    const name = typeof body.name === "string" ? body.name.trim() : ""
    const phone = typeof body.phone === "string" ? body.phone.trim() : ""
    const productType = body.productType as ProductType | undefined
    if (!name || !phone) {
      return NextResponse.json(
        { error: "Name and phone required" },
        { status: 400 }
      )
    }
    if (!productType || !Object.values(ProductType).includes(productType)) {
      return NextResponse.json(
        { error: "Valid productType required (FWA, M2M, LIPA, MKULIMA)" },
        { status: 400 }
      )
    }

    const opportunity = await prisma.opportunity.create({
      data: {
        name,
        phone,
        productType,
        businessType: body.businessType ?? null,
        district: body.district ?? null,
        region: body.region ?? null,
        farmerType: body.farmerType ?? null,
        cropType: body.cropType ?? null,
        estimatedVolume: body.estimatedVolume ?? null,
        farmLocation: body.farmLocation ?? null,
        status: "NEW",
        ownerId: payload.userId,
      },
    })
    return NextResponse.json(opportunity)
  } catch (e) {
    console.error("Opportunity create error:", e)
    return NextResponse.json({ error: "Failed to create opportunity" }, { status: 500 })
  }
}
