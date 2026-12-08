import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { commerceStaff, commerceError, noStore } from "@/lib/commerce/server"
export async function GET(request: Request) {
  try {
    await commerceStaff(request)
    const applications = await prisma.lipaApplication.findMany({ orderBy: { createdAt: "desc" }, take: 100,
      include: { documents: { select: { id: true, originalName: true, documentType: true, bytes: true } } } })
    return NextResponse.json({ applications }, { headers: noStore })
  } catch (e) { return commerceError(e) }
}
export async function PATCH(request: Request) {
  try {
    const staff = await commerceStaff(request, true)
    const value = z.object({ id: z.string().uuid(), status: z.enum(["NEW","REVIEWING","MISSING_DOCUMENTS","APPROVED","REJECTED"]), reviewNote: z.string().max(3000) }).parse(await request.json())
    const application = await prisma.lipaApplication.update({ where: { id: value.id }, data: { status: value.status, reviewNote: value.reviewNote, reviewedBy: staff.id } })
    return NextResponse.json({ id: application.id, status: application.status }, { headers: noStore })
  } catch (e) { return commerceError(e) }
}
