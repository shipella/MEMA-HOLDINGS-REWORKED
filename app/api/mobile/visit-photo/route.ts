import { NextResponse } from "next/server"
import sharp from "sharp"
import { prisma } from "@/lib/db"
import { getMobileUser } from "@/lib/mobile/auth"
import { limitedForm, RequestBodyError } from "@/lib/request-body"
import { rateLimit, getClientIp } from "@/lib/rate-limit"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
const maxSize = 4 * 1024 * 1024

/**
 * Upload one customer-visit/onboarding photo from the RTM app.
 * Form fields: syncId (visit sync id), photoKey (idempotency key, unique per
 * photo), photo (image file). The visit must already exist (uploaded after
 * the batch sync), so retries with the same photoKey upsert instead of
 * duplicating. Stored resized WebP like profile photos.
 */
export async function POST(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    if (!rateLimit(`mobile-visit-photo:${staff.id}:${getClientIp(request)}`, 60, 60000)) return json({ error: "Too many requests" }, 429)
    const form = await limitedForm(request, maxSize + 16384)
    const syncId = String(form.get("syncId") || "").trim()
    const photoKey = String(form.get("photoKey") || "").trim()
    const file = form.get("photo")
    if (!syncId || !photoKey || photoKey.length > 100) return json({ error: "Visit and photo references are required." }, 400)
    if (!(file instanceof File) || !file.size || file.size > maxSize) return json({ error: "Choose a JPEG, PNG or WebP image up to 4 MB." }, 400)
    const visit = await prisma.visit.findUnique({ where: { syncId }, select: { id: true, userId: true } })
    if (!visit || visit.userId !== staff.id) return json({ error: "Visit not found. Sync the visit first, then upload its photos." }, 404)
    let content: Buffer
    try {
      const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25000000 })
      const { format } = await image.metadata()
      if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("Invalid image")
      content = await image.rotate().resize(1280, 1280, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
    } catch {
      return json({ error: "Use a valid JPEG, PNG or WebP image." }, 400)
    }
    const photo = await prisma.visitPhoto.upsert({
      where: { syncId: photoKey },
      create: { syncId: photoKey, visitId: visit.id, userId: staff.id, content: new Uint8Array(content), contentType: "image/webp" },
      update: { visitId: visit.id, userId: staff.id, content: new Uint8Array(content), contentType: "image/webp" },
    })
    return json({ id: photo.id }, 201)
  } catch (e) {
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return json({ error: "Photo upload failed. Please retry." }, 503)
  }
}
