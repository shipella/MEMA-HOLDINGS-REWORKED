import { NextResponse } from "next/server"
import { z } from "zod"
import { createMfaChallenge, credentialVersion, verifyMfaChallenge } from "@/lib/auth"
import { authenticator, authenticatorCounter, decryptMfaSecret, matchesMfaDigest, MFA_WINDOW_SECONDS, mfaCodeDigest, newMfaCode } from "@/lib/crm/mfa"
import { issueMobileTokens } from "@/lib/mobile/auth"
import { prisma } from "@/lib/db"
import { rateLimit } from "@/lib/rate-limit"
import { limitedJson, RequestBodyError } from "@/lib/request-body"

export const dynamic = "force-dynamic"

const input = z.object({
  challengeToken: z.string().min(1).max(4096),
  step: z.enum(["setup", "verify", "recover"]),
  code: z.string().trim().min(1).max(64),
  deviceName: z.string().trim().max(120).optional(),
})
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
const failure = (error: string, status: number) => json({ error }, status)

export async function POST(request: Request) {
  try {
    const parsed = input.safeParse(await limitedJson(request, 8192))
    if (!parsed.success) return failure("Enter a valid verification code.", 400)
    const { challengeToken, step, code, deviceName } = parsed.data
    const challenge = await verifyMfaChallenge(challengeToken)
    if (!challenge) return failure("Sign in again to get a new verification session.", 401)
    if (!rateLimit(`mobile-mfa:${challenge.userId}`, 8, 5 * 60000)) return failure("Too many attempts. Wait five minutes and sign in again.", 429)

    const user = await prisma.user.findUnique({ where: { id: challenge.userId }, include: { crmMfa: true, role: true } })
    const mfa = user?.crmMfa
    if (!user?.active || user.inviteDigest || !mfa || mfa.generation !== challenge.generation || mfa.revision !== challenge.revision ||
        credentialVersion(user.password, user.sessionVersion) !== challenge.credentialVersion) {
      return failure("Sign in again to get a new verification session.", 401)
    }
    if (!mfa.enabled && !mfa.autoEnroll && (!mfa.setupDigest || !mfa.setupExpires || mfa.setupExpires <= new Date())) {
      return failure("Ask your MEMA administrator for a new setup code.", 403)
    }
    if (step === "setup") {
      if (mfa.enabled || !mfa.setupDigest || !matchesMfaDigest(code, mfa.setupDigest)) return failure("That setup code is not valid.", 400)
      const secret = decryptMfaSecret(mfa.secret, user.id)
      const { expiresAt, ...payload } = challenge
      const nextChallenge = await createMfaChallenge({ ...payload, setupApproved: true }, expiresAt)
      return json({
        next: "verify",
        challengeToken: nextChallenge,
        secret,
        otpAuthUrl: authenticator(secret, user.email).toString(),
        expiresInSeconds: Math.max(0, expiresAt - Math.floor(Date.now() / 1000)),
      })
    }

    let recoveryCodes: string[] | undefined
    let recovery = Array.isArray(mfa.recovery) ? mfa.recovery.filter((entry): entry is string => typeof entry === "string") : []
    let counter = mfa.lastCounter
    if (step === "recover") {
      const digest = mfaCodeDigest(code)
      if (!mfa.enabled || !recovery.includes(digest)) return failure("That recovery code is not valid or has already been used.", 400)
      recovery = recovery.filter(value => value !== digest)
    } else {
      if (!mfa.enabled && !challenge.setupApproved) return failure("Enter your administrator-issued setup code first.", 403)
      const verified = /^\d{6}$/.test(code) ? authenticatorCounter(decryptMfaSecret(mfa.secret, user.id), code) : null
      if (verified === null || verified <= counter) return failure("Enter a current, unused code from your authenticator app.", 400)
      counter = verified
      if (!mfa.enabled) {
        recoveryCodes = Array.from({ length: 8 }, newMfaCode)
        recovery = recoveryCodes.map(mfaCodeDigest)
      }
    }
    const used = await prisma.crmMfa.updateMany({
      where: { userId: user.id, generation: mfa.generation, revision: mfa.revision },
      data: { enabled: true, autoEnroll: false, setupDigest: null, setupExpires: null, lastCounter: counter, recovery, revision: { increment: 1 } },
    })
    if (!used.count) return failure("Verification changed. Sign in again.", 409)
    const tokens = await issueMobileTokens(user, deviceName)
    return json({
      ...tokens,
      user: { id: user.id, email: user.email, name: user.name, role: user.role.name, photoUrl: user.photoUrl?.startsWith("/api/crm/profile/photo?") ? user.photoUrl : null },
      ...(recoveryCodes ? { recoveryCodes } : {}),
    })
  } catch (error) {
    if (error instanceof RequestBodyError) return failure(error.message, error.status)
    if (error instanceof SyntaxError) return failure("Invalid JSON", 400)
    return failure("Verification is unavailable. Contact your MEMA administrator if it persists.", 503)
  }
}
