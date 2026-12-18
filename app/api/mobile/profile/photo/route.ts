import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import sharp from "sharp"
import { prisma } from "@/lib/db"
import { getMobileUser } from "@/lib/mobile/auth"
import { limitedForm, RequestBodyError } from "@/lib/request-body"
import { rateLimit, getClientIp } from "@/lib/rate-limit"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
const maxSize = 2 * 1024 * 1024

/** Upload the Day-In selfie (or any profile photo) from the RTM app. Stored resized WebP like CRM profile photos. */
export async function POST(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    if (!rateLimit(`mobile-photo:${staff.id}:${getClientIp(request)}`, 12, 60000)) return json({ error: "Too many requests" }, 429)
    const file = (await limitedForm(request, maxSize + 16384)).get("photo")
    if (!(file instanceof File) || !file.size || file.size > maxSize) return json({ error: "Choose a JPEG, PNG or WebP image up to 2 MB." }, 400)
    let content: Buffer
    try {
      const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16000000 })
      const { format } = await image.metadata()
      if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("Invalid image")
      content = await image.rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 82 }).toBuffer()
    } catch {
      return json({ error: "Use a valid JPEG, PNG or WebP image under 16 megapixels." }, 400)
    }
    const photoUrl = `/api/crm/profile/photo?v=${randomUUID()}`
    await prisma.$transaction([
      prisma.profilePhoto.upsert({ where: { userId: staff.id }, create: { userId: staff.id, content: new Uint8Array(content) }, update: { content: new Uint8Array(content) } }),
      prisma.user.update({ where: { id: staff.id }, data: { photoUrl } }),
    ])
    return json({ photoUrl })
  } catch (e) {
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return json({ error: "Database unavailable" }, 503)
  }
}

/** Serves the signed-in agent's own profile photo to the RTM app (Bearer auth). */
export async function GET(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    const photo = await prisma.profilePhoto.findUnique({
      where: { userId: staff.id },
      select: { content: true },
    })
    if (!photo) return json({ error: "No profile photo" }, 404)
    return new NextResponse(Buffer.from(photo.content), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
      },
    })
  } catch {
    return json({ error: "Photo unavailable" }, 503)
  }
}
