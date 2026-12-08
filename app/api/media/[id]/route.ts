import { prisma } from "@/lib/db"
import { readUpload } from "@/lib/commerce/uploads"
export const runtime = "nodejs"
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const asset = await prisma.mediaAsset.findFirst({ where: { id, publicImage: true } })
    if (!asset) return new Response("Not found", { status: 404 })
    return new Response(new Uint8Array(await readUpload(asset.storageKey)), { headers: {
      "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=86400",
    } })
  } catch { return new Response("Image unavailable", { status: 503 }) }
}
