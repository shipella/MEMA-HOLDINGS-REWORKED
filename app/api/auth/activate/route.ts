import { randomUUID } from "node:crypto"
import { z } from "zod"
import { hashPassword } from "@/lib/auth"
import { createMfaSecret, encryptMfaSecret } from "@/lib/crm/mfa"
import { invitationDigest } from "@/lib/crm/staff-invitation"
import { sameOrigin } from "@/lib/request-origin"
import { prisma } from "@/lib/db"
import { commerceError, CommerceError, noStore } from "@/lib/commerce/server"
import { getClientIp, rateLimit } from "@/lib/rate-limit"
import { limitedJson } from "@/lib/request-body"

const input = z.object({
  token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  password: z.string().min(16).refine(value => Buffer.byteLength(value, "utf8") <= 72, "Use no more than 72 UTF-8 bytes."),
})
const unavailable = () => new CommerceError("This invitation is invalid, expired, or already used. Ask your administrator for a new link.")

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) throw new CommerceError("Invalid origin", 403)
    if (!rateLimit(`crm-activate:${getClientIp(request)}`, 10, 60000)) throw new CommerceError("Please wait before trying again.", 429)
    const value = input.parse(await limitedJson(request, 4096))
    const where = { active: true, inviteDigest: invitationDigest(value.token), inviteExpires: { gt: new Date() } }
    const user = await prisma.user.findFirst({ where, select: { id: true } })
    if (!user) throw unavailable()
    const password = await hashPassword(value.password)
    const credential = {
      secret: encryptMfaSecret(createMfaSecret(), user.id), generation: randomUUID(), autoEnroll: true,
      enabled: false, setupDigest: null, setupExpires: null, lastCounter: -1, recovery: [],
    }
    await prisma.$transaction(async tx => {
      const updated = await tx.user.updateMany({
        where: { ...where, id: user.id, inviteExpires: { gt: new Date() } },
        data: { password, inviteDigest: null, inviteExpires: null, sessionVersion: { increment: 1 } },
      })
      if (!updated.count) throw unavailable()
      await tx.crmMfa.upsert({
        where: { userId: user.id }, create: { userId: user.id, ...credential },
        update: { ...credential, revision: { increment: 1 } },
      })
    })
    return Response.json({ saved: true }, { headers: noStore })
  } catch (error) { return commerceError(error) }
}
