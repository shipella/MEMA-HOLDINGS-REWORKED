import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { verifyPassword } from "@/lib/auth"
import { issueMobileTokens } from "@/lib/mobile/auth"
import { getClientIp, logErrorInfo, rateLimit } from "@/lib/rate-limit"
import { limitedJson, RequestBodyError } from "@/lib/request-body"

export const dynamic = "force-dynamic"

/**
 * RTM app sign-in: email + password only. Field agents are NOT required to
 * use an authenticator app in the mobile app (CRM web keeps MFA). The
 * legacy /api/mobile/mfa endpoint remains for older app builds.
 */
const credentials = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(256),
  deviceName: z.string().trim().max(120).optional(),
})
const dummyHash = "$2b$12$.2.4sNfv6G1JREcuX8pFFv6G1JREcuX8pFPeh.ELnxvbfGL8z19x5kDGlMHz3l9mOLm"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function POST(request: Request) {
  try {
    if (!rateLimit(`mobile-login:${getClientIp(request)}`, 10, 60 * 1000)) return json({ error: "Too many requests" }, 429)
    const input = credentials.safeParse(await limitedJson(request, 4096))
    if (!input.success) return json({ error: "Email and password required" }, 400)
    const { email, password, deviceName } = input.data
    if (!rateLimit(`mobile-login-account:${email.toLowerCase()}`, 10, 60 * 1000)) return json({ error: "Too many requests" }, 429)

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { role: true },
    })
    const ok = await verifyPassword(password, user?.password ?? dummyHash)
    if (!user?.active || user.inviteDigest || !ok) return json({ error: "Invalid email or password" }, 401)

    const tokens = await issueMobileTokens(user, deviceName)
    return json({
      ...tokens,
      user: { id: user.id, email: user.email, name: user.name, role: user.role.name, photoUrl: user.photoUrl?.startsWith("/api/crm/profile/photo?") ? user.photoUrl : null },
    })
  } catch (e) {
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    if (e instanceof SyntaxError) return json({ error: "Invalid JSON" }, 400)
    console.error("Mobile login error:", logErrorInfo(e))
    return json({ error: "Login failed" }, 500)
  }
}
