import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { commerceStaff, commerceError, CommerceError } from "@/lib/commerce/server"
import { limitedForm, storeUpload, removeUpload } from "@/lib/commerce/uploads"
export const runtime = "nodejs"
export async function POST(request: Request) {
  let key = ""
  try {
    await commerceStaff(request, true)
    const form = await limitedForm(request, 6 * 1024 * 1024), file = form.get("image")
    if (!(file instanceof File)) throw new CommerceError("Choose a JPEG or PNG image.")
    const upload = await storeUpload(file, true); key = upload.storageKey
    const asset = await prisma.mediaAsset.create({ data: upload })
    return NextResponse.json({ url: `/api/media/${asset.id}` }, { status: 201 })
  } catch (e) { if (key) await removeUpload(key); return commerceError(e) }
}
