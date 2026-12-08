import { NextResponse } from "next/server"
import { COOKIE_NAME, sessionCookieOptions } from "@/lib/auth"
import { sameOrigin } from "@/lib/crm/session"
import { MFA_COOKIE } from "@/lib/crm/mfa"

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 })
  const res = NextResponse.json({ ok: true })
  res.cookies.set(COOKIE_NAME, "", {
    ...sessionCookieOptions,
    maxAge: 0,
  })
  res.cookies.set(MFA_COOKIE, "", { ...sessionCookieOptions, maxAge: 0 })
  return res
}
