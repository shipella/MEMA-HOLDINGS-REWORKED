import { prisma } from "@/lib/db"
import { commerceError, commerceStaff, CommerceError, noStore } from "@/lib/commerce/server"
import { canAssignTargets } from "@/lib/crm/access"
import { targetInput } from "@/lib/crm/validation"
import { targetRecords } from "@/lib/crm/target-records"
import { limitedJson } from "@/lib/request-body"
import { rateLimit } from "@/lib/rate-limit"
import { reportDownload } from "@/lib/crm/report-workbook"

export async function GET(request: Request) {
  try {
    const staff = await commerceStaff(request)
    if (new URL(request.url).searchParams.get("format") === "xlsx") return await reportDownload("targets", staff)
    const canAssign = canAssignTargets(staff.role)
    const [rows, agents] = await Promise.all([
      targetRecords(staff),
      canAssign ? prisma.user.findMany({
        where: { active: true, inviteDigest: null, role: { name: "Sales Agent" } },
        select: { id: true, name: true, email: true }, orderBy: [{ name: "asc" }, { id: "asc" }],
      }) : [],
    ])
    return Response.json({ rows, agents, canAssign }, { headers: noStore })
  } catch (error) { return commerceError(error) }
}

export async function POST(request: Request) {
  try {
    const staff = await commerceStaff(request)
    if (!canAssignTargets(staff.role)) throw new CommerceError("Manager access required to assign targets.", 403)
    if (!rateLimit(`crm-targets:${staff.id}`, 40, 60000)) throw new CommerceError("Please wait before saving more targets.", 429)
    const input = targetInput.parse(await limitedJson(request, 4096))
    const [year, month] = input.month.split("-").map(Number)
    const key = { userId: input.userId, category: input.category, year, month }
    await prisma.$transaction(async tx => {
      const agent = await tx.user.findFirst({
        where: { id: key.userId, active: true, inviteDigest: null, role: { name: "Sales Agent" } }, select: { id: true },
      })
      if (!agent) throw new CommerceError("Choose an active sales agent.")
      await tx.target.upsert({
        where: { userId_month_year_category: key },
        update: { target: input.target }, create: { ...key, target: input.target },
      })
    }, { isolationLevel: "Serializable" })
    return Response.json({ saved: true }, { headers: noStore })
  } catch (error) { return commerceError(error) }
}
