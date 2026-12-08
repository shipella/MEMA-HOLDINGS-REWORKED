import { prisma } from "@/lib/db"
import { commerceStaff, commerceError, CommerceError, noStore } from "@/lib/commerce/server"
import { readUpload } from "@/lib/commerce/uploads"
export const runtime = "nodejs"
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    await commerceStaff(request)
    const { id } = await context.params
    const asset = await prisma.mediaAsset.findFirst({ where: { id, publicImage: false, applicationId: { not: null } } })
    if (!asset) throw new CommerceError("Document not found", 404)
    return new Response(new Uint8Array(await readUpload(asset.storageKey)), { headers: {
      ...noStore, "Content-Type": asset.mime, "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox",
      "Content-Disposition": `attachment; filename="document.${asset.mime === "application/pdf" ? "pdf" : "webp"}"`,
    } })
  } catch (e) { return commerceError(e) }
}
