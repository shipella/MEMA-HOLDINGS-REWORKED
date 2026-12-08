import { prisma } from "@/lib/db"
import { commerceStaff, commerceError, CommerceError, noStore } from "@/lib/commerce/server"
import { invoicePdf } from "@/lib/commerce/invoice-pdf"
export const runtime = "nodejs"
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const staff = await commerceStaff(request), { id } = await context.params
    const invoice = await prisma.salesInvoice.findFirst({ where: { id, ...(staff.managesAll ? {} : { OR: [{ createdBy: staff.id }, { order: { userId: staff.id } }] }) } })
    if (!invoice) throw new CommerceError("Invoice unavailable",404)
    return new Response(new Uint8Array(await invoicePdf(invoice)), { headers: { ...noStore, "Content-Type":"application/pdf", "X-Content-Type-Options":"nosniff", "Content-Disposition":`attachment; filename="${invoice.number}.pdf"` } })
  } catch(e){return commerceError(e)}
}
