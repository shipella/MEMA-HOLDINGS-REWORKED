import { prisma } from "@/lib/db"
import { commerceStaff, commerceError, CommerceError, noStore } from "@/lib/commerce/server"
import { readUpload } from "@/lib/commerce/uploads"

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await commerceStaff(request)
    const id = Number((await params).id)
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new CommerceError("Document not found.", 404)
    const document = await prisma.knowledgeBase.findUnique({ where: { id }, select: { storageKey: true } })
    if (!document?.storageKey) throw new CommerceError("Document not found.", 404)
    return new Response(new Uint8Array(await readUpload(document.storageKey)), { headers: {
      ...noStore, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="mema-knowledge-${id}.pdf"`,
      "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox",
    } })
  } catch (error) { return commerceError(error) }
}
