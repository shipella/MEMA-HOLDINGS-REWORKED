import { prisma } from "@/lib/db"
import { commerceError, commerceStaff, noStore, CommerceError } from "@/lib/commerce/server"
import { merchantInput } from "@/lib/commerce/tanqr"
import { limitedJson } from "@/lib/request-body"

export async function GET(request: Request) {
  try {
    await commerceStaff(request)
    const rows = await prisma.tanqrMerchant.findMany({orderBy:{createdAt:"desc"}})
    return Response.json(rows,{headers:noStore})
  } catch(e) { return commerceError(e) }
}

export async function POST(request: Request) {
  try {
    await commerceStaff(request)
    const data = merchantInput.parse(await limitedJson(request,2048))
    const row = await prisma.tanqrMerchant.upsert({where:{number:data.number},create:data,update:{}})
    if (row.name !== data.name) throw new CommerceError("This number already belongs to another name. Check the merchant details.",409)
    return Response.json(row,{headers:noStore})
  } catch(e) { return commerceError(e) }
}
