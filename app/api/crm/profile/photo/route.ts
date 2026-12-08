import { randomUUID } from "node:crypto"
import sharp from "sharp"
import { prisma } from "@/lib/db"
import { commerceError, commerceStaff, CommerceError, noStore } from "@/lib/commerce/server"
import { limitedForm } from "@/lib/request-body"
import { rateLimit } from "@/lib/rate-limit"

const maxSize = 2 * 1024 * 1024

export async function GET(request: Request) {
  try {
    const staff = await commerceStaff(request)
    const photo = await prisma.profilePhoto.findUnique({ where: { userId: staff.id } })
    if (!photo) throw new CommerceError("Profile photo not found.", 404)
    return new Response(new Uint8Array(photo.content), { headers: { ...noStore, "Content-Type": "image/webp" } })
  } catch (error) { return commerceError(error) }
}

export async function POST(request: Request) {
  try {
    const staff = await commerceStaff(request)
    if (!rateLimit(`crm-profile-photo:${staff.id}`, 8, 60000)) throw new CommerceError("Please wait before uploading again.", 429)
    const file = (await limitedForm(request, maxSize + 16384)).get("photo")
    if (!(file instanceof File) || !file.size || file.size > maxSize) throw new CommerceError("Choose a JPEG, PNG or WebP image up to 2 MB.")
    let content: Buffer<ArrayBufferLike>
    try {
      const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 16000000 })
      const { format } = await image.metadata()
      if (!format || !["jpeg", "png", "webp"].includes(format)) throw new Error("Invalid image")
      content = await image.rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 82 }).toBuffer()
    } catch {
      throw new CommerceError("Use a valid JPEG, PNG or WebP image under 16 megapixels.")
    }
    const photoUrl = `/api/crm/profile/photo?v=${randomUUID()}`
    await prisma.$transaction([
      prisma.profilePhoto.upsert({ where: { userId: staff.id }, create: { userId: staff.id, content: new Uint8Array(content) }, update: { content: new Uint8Array(content) } }),
      prisma.user.update({ where: { id: staff.id }, data: { photoUrl } }),
    ])
    return Response.json({ photoUrl }, { headers: noStore })
  } catch (error) { return commerceError(error) }
}
