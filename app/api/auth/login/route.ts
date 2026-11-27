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
import { verifyPassword, createToken, COOKIE_NAME } from "@/lib/auth"
import { getClientIp, logErrorInfo, rateLimit } from "@/lib/rate-limit"

export async function POST(request: Request) {
  try {
    // Rate-limit brute force: 5 attempts/min per IP.
    if (!rateLimit(`login:${getClientIp(request)}`, 5, 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 })
    }
    const body = await request.json()
    const email = typeof body.email === "string" ? body.email.trim().slice(0, 254) : ""
    const password = typeof body.password === "string" ? body.password.slice(0, 256) : ""

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password required" },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    })

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const ok = await verifyPassword(password, user.password)
    if (!ok) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const token = await createToken({ userId: user.id, email: user.email })
    const res = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role.name,
      },
    })

    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      // 12h — matches JWT exp (12h) so cookie and token expire together.
      maxAge: 12 * 60 * 60,
      path: "/",
    })

    return res
  } catch (e) {
    console.error("Login error:", logErrorInfo(e))
    return NextResponse.json({ error: "Login failed" }, { status: 500 })
  }
}
