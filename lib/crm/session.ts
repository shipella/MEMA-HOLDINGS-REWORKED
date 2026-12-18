import "server-only"
import { cookies } from "next/headers"
import { prisma } from "@/lib/db"
import { COOKIE_NAME, credentialVersion, verifyToken } from "@/lib/auth"
import { canManageAll } from "./validation"
import { cache } from "react"
import { mfaRequired } from "./mfa"
import { visibleModules } from "./access"
export { sameOrigin } from "@/lib/request-origin"

export const getStaff = cache(async () => {
  return staffFromToken((await cookies()).get(COOKIE_NAME)?.value)
})

export async function staffFromToken(token?: string, opts?: { allowWithoutMfa?: boolean }) {
  const session = token ? await verifyToken(token) : null
  if (!session?.credentialVersion) return null
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { role: true, crmMfa: { select: { enabled: true, generation: true } } },
  })
  if (!user?.active || user.inviteDigest || user.email !== session.email ||
      credentialVersion(user.password, user.sessionVersion) !== session.credentialVersion) return null
  const mfaVersion = user.crmMfa?.enabled ? user.crmMfa.generation : undefined
  if (!opts?.allowWithoutMfa && (mfaRequired() || user.crmMfa) && (!mfaVersion || session.mfaVersion !== mfaVersion)) return null
  return { id: user.id, email: user.email, name: user.name, role: user.role.name,
    photoUrl: user.photoUrl?.startsWith("/api/crm/profile/photo?") ? user.photoUrl : null,
    modules: visibleModules(user.role.name, user.access), managesAll: canManageAll(user.role.name), mfaVersion }
}
