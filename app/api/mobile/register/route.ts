import { NextResponse } from "next/server"
import { z } from "zod"
import { createRemoteJWKSet, jwtVerify } from "jose"
import { prisma } from "@/lib/db"
import { hashPassword } from "@/lib/auth"
import { limitedJson, RequestBodyError } from "@/lib/request-body"
import { getClientIp, rateLimit } from "@/lib/rate-limit"

export const dynamic = "force-dynamic"
const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"))
const input = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(7).max(40).regex(/^[+\d ()-]+$/),
  password: z.string().min(12).max(128),
  googleIdToken: z.string().max(8192).optional(),
})
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })

export async function POST(request: Request) {
  try {
    if (!rateLimit(`agent-register:${getClientIp(request)}`, 5, 3600000)) return json({ error: "Too many applications. Please try later." }, 429)
    const parsed = input.safeParse(await limitedJson(request, 16384))
    if (!parsed.success) return json({ error: parsed.error.issues[0]?.message ?? "Check your application." }, 400)
    const data = parsed.data
    const email = data.email.toLowerCase()
    let googleSub: string | undefined
    if (data.googleIdToken) {
      const audiences = (process.env.GOOGLE_MOBILE_CLIENT_IDS ?? "").split(",").map(v => v.trim()).filter(Boolean)
      if (!audiences.length) return json({ error: "Google signup is not configured. Apply using email instead." }, 503)
      try {
        const { payload } = await jwtVerify(data.googleIdToken, googleKeys, {
          audience: audiences, issuer: ["https://accounts.google.com", "accounts.google.com"], algorithms: ["RS256"],
        })
        if (payload.email_verified !== true || typeof payload.email !== "string" || payload.email.toLowerCase() !== email || !payload.sub) {
          return json({ error: "Google account could not be verified." }, 401)
        }
        googleSub = payload.sub
      } catch { return json({ error: "Google sign-in expired. Please try again." }, 401) }
    }
    // Generic response prevents account/application enumeration. Never overwrite an existing applicant.
    const existingUser = await prisma.user.findUnique({ where: { email }, select: { id: true } })
    if (!existingUser) {
      const passwordHash = await hashPassword(data.password)
      await prisma.agentApplication.upsert({
        where: { email }, update: {},
        create: { email, name: data.name, phone: data.phone, passwordHash, googleSub, provider: googleSub ? "GOOGLE" : "PASSWORD" },
      })
    }
    return json({ message: "Application received. A CRM administrator must approve your account before you can sign in." }, 202)
  } catch (error) {
    if (error instanceof RequestBodyError) return json({ error: error.message }, error.status)
    return json({ error: "Application unavailable. Please try again." }, 503)
  }
}
