import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getStaff, sameOrigin } from "@/lib/crm/session"
import { COOKIE_NAME, createToken, credentialVersion, sessionCookieOptions, verifyPassword, hashPassword } from "@/lib/auth"
import { rateLimit } from "@/lib/rate-limit"
import { limitedJson, RequestBodyError } from "@/lib/request-body"
import { z } from "zod"
export async function GET() {
  try {
    const staff = await getStaff()
    if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const { id, email, name, role, managesAll, photoUrl } = staff
    return NextResponse.json({ id, email, name, role, managesAll, photoUrl })
  }
  catch{return NextResponse.json({error:"Database unavailable"},{status:503})}
}
export async function PATCH(request:Request) {
  try {
    if(!sameOrigin(request))return NextResponse.json({error:"Invalid origin"},{status:403})
    const staff=await getStaff()
    if(!staff)return NextResponse.json({error:"Unauthorized"},{status:401})
    if(!rateLimit(`password:${staff.id}`,5,60000))return NextResponse.json({error:"Please wait before trying again."},{status:429})
    const data = z.object({
      name: z.string().trim().min(1).max(120),
      currentPassword: z.string().min(1).max(256),
      newPassword: z.string().min(16).refine(value => Buffer.byteLength(value, "utf8") <= 72, "Use a password no longer than 72 UTF-8 bytes."),
    }).parse(await limitedJson(request, 4096))
    const user = await prisma.user.findUniqueOrThrow({ where: { id: staff.id }, select: { password: true, sessionVersion: true } })
    if(!(await verifyPassword(data.currentPassword,user.password)))return NextResponse.json({error:"Current password is incorrect."},{status:400})
    const password = await hashPassword(data.newPassword)
    const token = await createToken({ userId: staff.id, email: staff.email,
      credentialVersion: credentialVersion(password, user.sessionVersion), mfaVersion: staff.mfaVersion })
    const saved = await prisma.user.updateMany({
      where: { id: staff.id, active: true, password: user.password, sessionVersion: user.sessionVersion },
      data: { name: data.name, password },
    })
    if (!saved.count) return NextResponse.json({ error: "Password changed in another request. Sign in again." }, { status: 409 })
    const response = NextResponse.json({ saved: true })
    response.cookies.set(COOKIE_NAME, token, sessionCookieOptions)
    return response
  } catch (error) {
    if (error instanceof RequestBodyError) return NextResponse.json({ error: error.message }, { status: error.status })
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0].message }, { status: 400 })
    return NextResponse.json({ error: "Could not save profile" }, { status: 503 })
  }
}
