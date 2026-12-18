import "server-only"
import { createHash, randomBytes } from "node:crypto"
import { prisma } from "@/lib/db"
import { createToken, credentialVersion } from "@/lib/auth"
import { staffFromToken } from "@/lib/crm/session"

export type MobileStaff = NonNullable<Awaited<ReturnType<typeof staffFromToken>>>

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex")

const REFRESH_DAYS = 30

export async function issueMobileTokens(user: { id: number; email: string; password: string; sessionVersion: number }, deviceName?: string) {
  const version = credentialVersion(user.password, user.sessionVersion)
  const mfa = await prisma.crmMfa.findUnique({ where: { userId: user.id }, select: { enabled: true, generation: true } })
  const accessToken = await createToken({
    userId: user.id,
    email: user.email,
    credentialVersion: version,
    ...(mfa?.enabled ? { mfaVersion: mfa.generation } : {}),
  })
  const refreshToken = randomBytes(32).toString("base64url")
  await prisma.mobileSession.create({
    data: {
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      deviceName: deviceName?.slice(0, 120) || null,
      expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
    },
  })
  return { accessToken, refreshToken }
}

export async function rotateMobileSession(refreshToken: string, deviceName?: string) {
  const hash = hashToken(refreshToken)
  const session = await prisma.mobileSession.findUnique({
    where: { refreshTokenHash: hash },
    include: { user: { include: { role: true, crmMfa: { select: { enabled: true, generation: true } } } } },
  })
  if (!session || session.revokedAt || session.expiresAt <= new Date()) return null
  const user = session.user
  if (!user.active || user.inviteDigest) return null
  // Mobile (RTM app) sign-in is password-only by design — no authenticator
  // required in the app. CRM web sessions still enforce MFA via getStaff().
  const tokens = await issueMobileTokens(user, deviceName ?? session.deviceName ?? undefined)
  await prisma.$transaction([
    prisma.mobileSession.update({ where: { id: session.id }, data: { revokedAt: new Date() } }),
    prisma.mobileSession.updateMany({ where: { refreshTokenHash: hashToken(tokens.refreshToken) }, data: { lastUsedAt: new Date() } }),
  ])
  return tokens
}

/** Authenticate a mobile API request from its Bearer access token. */
export async function getMobileUser(request: Request): Promise<MobileStaff | null> {
  const header = request.headers.get("authorization") || ""
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : ""
  if (!token) return null
  return staffFromToken(token, { allowWithoutMfa: true })
}

export const publicUser = (staff: MobileStaff) => ({
  id: staff.id, email: staff.email, name: staff.name, role: staff.role, modules: staff.modules,
  photoUrl: staff.photoUrl,
})
