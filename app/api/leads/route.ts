import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export async function GET() {
  try {
    const leads = await prisma.lead.findMany({
      orderBy: { createdAt: "desc" },
    })
    return NextResponse.json(leads)
  } catch (e) {
    console.error("Error fetching leads:", e)
    return NextResponse.json({ error: "Failed to fetch leads" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const name = formData.get("name") as string
    const phone = formData.get("phone") as string
    const planType = formData.get("planType") as string
    const packageSelected = formData.get("packageSelected") as string
    const location = formData.get("location") as string
    const gpsLocation = formData.get("gpsLocation") as string
    const contract = formData.get("contract") as File | null

    if (!name || !phone || !planType) {
      return NextResponse.json(
        { error: "Name, phone, and plan type are required" },
        { status: 400 }
      )
    }

    let signedContract: string | null = null
    let contractMimeType: string | null = null

    if (contract) {
      const bytes = await contract.arrayBuffer()
      const buffer = Buffer.from(bytes)
      signedContract = buffer.toString("base64")
      contractMimeType = contract.type
    }

    const lead = await prisma.lead.create({
      data: {
        name,
        phone,
        planType,
        packageSelected: packageSelected || null,
        location: location || null,
        gpsLocation: gpsLocation || null,
        signedContract,
        contractMimeType,
      },
    })

    return NextResponse.json(lead)
  } catch (e) {
    console.error("Error creating lead:", e)
    return NextResponse.json({ error: "Failed to create lead" }, { status: 500 })
  }
}
