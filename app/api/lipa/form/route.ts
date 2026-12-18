import { readFile } from "node:fs/promises"
import { prisma } from "@/lib/db"
import { readUpload } from "@/lib/commerce/uploads"
import { commerceError, noStore } from "@/lib/commerce/server"

export async function GET() {
  try {
    const setting = await prisma.settings.findUnique({where:{key:"lipa.blankForm"}})
    const bytes = setting?.value ? await readUpload(setting.value)
      : await readFile("public/media/lipa-company-merchant-form.pdf")
    return new Response(new Uint8Array(bytes),{headers:{...noStore,
      "Content-Type":"application/pdf","X-Content-Type-Options":"nosniff",
      "Content-Disposition":'attachment; filename="LIPA COMPANY MERCHANT FORM.pdf"'}})
  } catch(e) {return commerceError(e)}
}
