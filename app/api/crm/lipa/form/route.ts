import { prisma } from "@/lib/db"
import { isAdmin } from "@/lib/crm/access"
import { commerceStaff, CommerceError, commerceError } from "@/lib/commerce/server"
import { limitedForm, MAX_FILE_BYTES, storePdfUpload, removeUpload } from "@/lib/commerce/uploads"

export async function POST(request:Request) {
  try {
    const staff = await commerceStaff(request,true)
    if (!isAdmin(staff.role)) throw new CommerceError("Administrator access required.",403)
    const file = (await limitedForm(request,MAX_FILE_BYTES+16384)).get("form")
    if (!(file instanceof File)) throw new CommerceError("Choose the blank PDF form.")
    const {storageKey:value} = await storePdfUpload(file)
    const key = "lipa.blankForm"
    try {
      await prisma.settings.upsert({where:{key},create:{key,value},update:{value}})
    } catch(e) {await removeUpload(value); throw e}
    return Response.json({ok:true})
  } catch(e) {return commerceError(e)}
}
