import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getStaff } from "@/lib/crm/session"

export const dynamic = "force-dynamic"

/** Serves one visit photo to CRM staff (managers: all; agents: own visits). */
export async function GET(request: Request) {
  try {
    const staff = await getStaff()
    if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (!staff.modules.includes("rtm")) return NextResponse.json({ error: "RTM field force access required" }, { status: 403 })
    const id = Number(new URL(request.url).searchParams.get("id"))
    if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: "Photo id required" }, { status: 400 })
    const photo = await prisma.visitPhoto.findUnique({
      where: { id },
      select: { content: true, contentType: true, visit: { select: { userId: true } } },
    })
    if (!photo) return NextResponse.json({ error: "Photo not found" }, { status: 404 })
    if (!staff.managesAll && photo.visit?.userId !== staff.id) {
      return NextResponse.json({ error: "Photo not found" }, { status: 404 })
    }
    return new NextResponse(Buffer.from(photo.content), {
      headers: {
        "Content-Type": photo.contentType || "image/webp",
        "Cache-Control": "private, no-store",
      },
    })
  } catch {
    return NextResponse.json({ error: "Photo unavailable" }, { status: 503 })
  }
}
