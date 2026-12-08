/**
 * POST /api/auth/login — CRM staff login (12h JWT in httpOnly cookie).
 *
 * Body: { email: string, password: string }
 * Returns: { user: { id, email, name, role } } + Set-Cookie: crm_session (12h, httpOnly, lax)
 * Errors: 400 missing fields, 401 invalid credentials, 429 >5/min per IP, 500 login failed.
 * Requires AUTH_SECRET. Passwords verified with bcryptjs; tokens signed with jose (HS256, 12h).
 */
import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { verifyPassword, createToken, createMfaChallenge, COOKIE_NAME, credentialVersion, sessionCookieOptions } from "@/lib/auth"
import { MFA_COOKIE, MFA_WINDOW_SECONDS, mfaRequired } from "@/lib/crm/mfa"
import { getClientIp, logErrorInfo, rateLimit } from "@/lib/rate-limit"
import { sameOrigin } from "@/lib/crm/session"
import { limitedJson, RequestBodyError } from "@/lib/request-body"
import { z } from "zod"
import QRCode from "qrcode"
import { authenticator, decryptMfaSecret } from "@/lib/crm/mfa"

const credentials = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(256) })
const dummyHash = "$2b$12$.2.4sNfv6G1JREcuX8pFPeh.ELnxvbfGL8z19x5kDGlMHz3l9mOLm"

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 })
    // Rate-limit brute force: 5 attempts/min per IP.
    if (!rateLimit(`login:${getClientIp(request)}`, 5, 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    }
    const input = credentials.safeParse(await limitedJson(request, 4096))
    if (!input.success) {
      return NextResponse.json(
        { error: "Email and password required" },
        { status: 400 }
      )
    }
    const { email, password } = input.data
    if (!rateLimit(`login-account:${email.toLowerCase()}`, 10, 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { role: true, crmMfa: true },
    })

    const ok = await verifyPassword(password, user?.password ?? dummyHash)
    if (!user?.active || user.inviteDigest || !ok) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const version = credentialVersion(user.password, user.sessionVersion)
    if (mfaRequired() || user.crmMfa) {
      const mfa = user.crmMfa
      if (!mfa || (!mfa.enabled && !mfa.autoEnroll && (!mfa.setupExpires || mfa.setupExpires <= new Date()))) {
        return NextResponse.json({ error: "Ask your MEMA administrator for a new authenticator setup code." }, { status: 403 })
      }
      const autoEnroll = mfa.autoEnroll && !mfa.enabled
      const challenge = await createMfaChallenge({ userId: user.id, credentialVersion: version, generation: mfa.generation,
        revision: mfa.revision, setupApproved: autoEnroll })
      const secret = autoEnroll ? decryptMfaSecret(mfa.secret, user.id) : undefined
      const qr = secret ? await QRCode.toDataURL(authenticator(secret, user.email).toString(), { width: 180, margin: 2 }) : undefined
      const response = NextResponse.json({ next: mfa.enabled || autoEnroll ? "verify" : "setup", secret, qr }, { status: 202 })
      response.cookies.set(COOKIE_NAME, "", { ...sessionCookieOptions, maxAge: 0 })
      response.cookies.set(MFA_COOKIE, challenge, { ...sessionCookieOptions, maxAge: MFA_WINDOW_SECONDS })
      return response
    }
    const token = await createToken({ userId: user.id, email: user.email, credentialVersion: version })
    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role.name,
      },
    })

    res.cookies.set(COOKIE_NAME, token, sessionCookieOptions)

    return res
  } catch (e) {
    if (e instanceof RequestBodyError) return NextResponse.json({ error: e.message }, { status: e.status })
    if (e instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
    console.error("Login error:", logErrorInfo(e))
    return NextResponse.json({ error: "Login failed" }, { status: 500 })
  }
}
