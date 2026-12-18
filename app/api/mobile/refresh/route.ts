import { NextResponse } from "next/server"
import { z } from "zod"
import { rotateMobileSession, publicUser } from "@/lib/mobile/auth"
import { staffFromToken } from "@/lib/crm/session"
import { limitedJson, RequestBodyError } from "@/lib/request-body"
import { rateLimit, getClientIp } from "@/lib/rate-limit"

export const dynamic = "force-dynamic"

const input = z.object({
  refreshToken: z.string().min(1).max(512),
  deviceName: z.string().trim().max(120).optional(),
})
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function POST(request: Request) {
  try {
    if (!rateLimit(`mobile-refresh:${getClientIp(request)}`, 30, 60 * 1000)) return json({ error: "Too many requests" }, 429)
    const parsed = input.safeParse(await limitedJson(request, 4096))
    if (!parsed.success) return json({ error: "Refresh token required" }, 400)
    const tokens = await rotateMobileSession(parsed.data.refreshToken, parsed.data.deviceName)
    if (!tokens) return json({ error: "Session expired. Sign in again." }, 401)
    const staff = await staffFromToken(tokens.accessToken)
    return json({ ...tokens, ...(staff ? { user: publicUser(staff) } : {}) })
  } catch (e) {
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return json({ error: "Could not refresh session" }, 500)
  }
}
