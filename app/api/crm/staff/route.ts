import { randomBytes } from "node:crypto"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { hashPassword } from "@/lib/auth"
import { commerceError, commerceStaff, CommerceError, noStore } from "@/lib/commerce/server"
import { isAdmin, isModule, staffRoles, visibleModules } from "@/lib/crm/access"
import { newInvitation, sendStaffInvitation } from "@/lib/crm/staff-invitation"
import { limitedJson } from "@/lib/request-body"
import { rateLimit } from "@/lib/rate-limit"

const selection = {
  id: true, email: true, name: true, active: true, access: true, inviteExpires: true,
  role: { select: { name: true } },
} as const
const role = z.enum(staffRoles)
const modules = z.array(z.string().refine(isModule)).max(30).transform(values => [...new Set(values)])
const createInput = z.object({ name: z.string().trim().min(1).max(120), email: z.email().max(190).toLowerCase(), role, modules })
const updateInput = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), id: z.number().int().positive(), active: z.boolean(), role: role.optional(), modules }),
  z.object({ action: z.literal("resend"), id: z.number().int().positive() }),
])

async function administrator(request: Request) {
  const staff = await commerceStaff(request)
  if (!isAdmin(staff.role)) throw new CommerceError("Administrator access required.", 403)
  if (request.method !== "GET" && !rateLimit(`staff-admin:${staff.id}`, 25, 60000)) {
    throw new CommerceError("Please wait before making more staff changes.", 429)
  }
  return staff
}

export async function DELETE(request: Request) {
  try {
    const admin = await administrator(request)
    const {id,email} = z.object({id:z.number().int().positive(),email:z.string().min(1)}).parse(await limitedJson(request,2048))
    await prisma.$transaction(async tx=>{
      const user = await tx.user.findUnique({where:{id},select:selection})
      if (!user || user.email !== email) throw new CommerceError("Account changed. Refresh before deleting.",409)
      if (admin.id === id || isAdmin(user.role.name)) throw new CommerceError("Administrator accounts are protected.",403)
      await tx.target.deleteMany({where:{userId:id}})
      await tx.agentApplication.deleteMany({where:{email}})
      await tx.agentApplication.updateMany({where:{reviewedById:id},data:{reviewedById:null}})
      await tx.lipaApplication.updateMany({where:{reviewedBy:id},data:{reviewedBy:null}})
      await tx.lipaQualifiedMerchant.updateMany({where:{userId:id},data:{userId:null,agentName:"Deleted agent"}})
      await tx.aiSettings.updateMany({where:{updatedById:id},data:{updatedById:null}})
      // Personal activity cascades; nullable shared customer/assignment FKs use SET NULL.
      await tx.user.delete({where:{id,email}})
    },{isolationLevel:"Serializable"})
    return Response.json({ok:true},{headers:noStore})
  } catch(e) {return commerceError(e)}
}

export async function GET(request: Request) {
  try {
    await administrator(request)
    const users = await prisma.user.findMany({ select: selection, orderBy: [{ name: "asc" }, { id: "asc" }] })
    return Response.json({ users: users.map(({ inviteExpires, access, role, ...user }) => ({
      ...user, role: role.name, modules: visibleModules(role.name, access), invited: !!inviteExpires,
    })) }, { headers: noStore })
  } catch (error) { return commerceError(error) }
}

export async function POST(request: Request) {
  try {
    await administrator(request)
    const input = createInput.parse(await limitedJson(request, 8192))
    const { token, ...invitation } = newInvitation()
    const password = await hashPassword(randomBytes(32).toString("hex"))
    const user = await prisma.user.create({
      data: { name: input.name, email: input.email, password, role: { connect: { name: input.role } }, access: input.modules, ...invitation },
      select: { id: true },
    })
    const sent = await sendStaffInvitation(input.email, token)
    return Response.json({ id: user.id, sent }, { status: 201, headers: noStore })
  } catch (error) { return commerceError(error) }
}

export async function PATCH(request: Request) {
  try {
    await administrator(request)
    const input = updateInput.parse(await limitedJson(request, 8192))
    const user = await prisma.user.findUnique({ where: { id: input.id }, select: { ...selection, inviteDigest: true, sessionVersion: true } })
    if (!user) throw new CommerceError("Staff account not found.", 404)
    if (isAdmin(user.role.name)) throw new CommerceError("Administrator accounts cannot be changed here.", 403)
    if (input.action === "resend") {
      if (!user.active || !user.inviteDigest) throw new CommerceError("Only active accounts awaiting setup can be invited again.", 409)
      const { token, ...invitation } = newInvitation()
      const updated = await prisma.user.updateMany({
        where: { id: user.id, active: true, inviteDigest: user.inviteDigest }, data: invitation,
      })
      if (!updated.count) throw new CommerceError("The account changed. Refresh before resending.", 409)
      return Response.json({ sent: await sendStaffInvitation(user.email, token) }, { headers: noStore })
    }
    const roleId = input.role ? (await prisma.role.findUniqueOrThrow({ where: { name: input.role }, select: { id: true } })).id : undefined
    const updated = await prisma.user.updateMany({
      where: { id: user.id, sessionVersion: user.sessionVersion, NOT: { role: { name: "Admin" } } },
      data: { active: input.active, access: input.modules, roleId, sessionVersion: { increment: 1 } },
    })
    if (!updated.count) throw new CommerceError("The account changed. Refresh before saving.", 409)
    return Response.json({ saved: true }, { headers: noStore })
  } catch (error) { return commerceError(error) }
}
