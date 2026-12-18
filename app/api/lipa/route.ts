import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { sameOrigin } from "@/lib/crm/session"
import { requiredDocuments, validateLipa } from "@/lib/commerce/contracts"
import { CommerceError, commerceError } from "@/lib/commerce/server"
import { limitedForm, storeUpload, removeUpload } from "@/lib/commerce/uploads"
import { getClientIp, rateLimit } from "@/lib/rate-limit"
export const runtime = "nodejs"
export async function POST(request: Request) {
  const stored: Awaited<ReturnType<typeof storeUpload>>[] = []
  try {
    if (!sameOrigin(request)) throw new CommerceError("Invalid origin", 403)
    if (!rateLimit(`lipa:${getClientIp(request)}`, 5, 3600000)) throw new CommerceError("Too many applications. Contact MEMA for help.", 429)
    const form = await limitedForm(request)
    const parsed = validateLipa(JSON.parse(String(form.get("details") || "{}")))
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 })
    const details = parsed.data
    const files: { file: File; documentType: string }[] = []
    for (const requirement of requiredDocuments(details.businessType, details.institutionType)) {
      const list = form.getAll(requirement.key).filter((v): v is File => v instanceof File && v.size > 0)
      if (requirement.required && !list.length) throw new CommerceError(`Upload: ${requirement.label}`)
      if (list.length > (requirement.multiple ? 15 : 1)) throw new CommerceError("Too many files in a document category.")
      for (const file of list) files.push({ file, documentType: requirement.key })
    }
    if (files.length > 25) throw new CommerceError("Maximum 25 documents per application.")
    const documents = []
    for (const { file, documentType } of files) {
      if(documentType==="businessPhoto"&&file.type!=="image/jpeg"&&file.type!=="image/png") throw new CommerceError("Business-front photo must be JPEG or PNG.")
      const saved = await storeUpload(file)
      stored.push(saved); documents.push({ ...saved, documentType })
    }
    const application = await prisma.lipaApplication.create({ data: {
      businessType: details.businessType, businessName: details.businessName, phone: details.phone,
      details, documents: { create: documents },
    } })
    return NextResponse.json({ reference: application.id, message: "Application received for staff review. Registration is not yet approved." }, { status: 201, headers: { "Cache-Control": "no-store" } })
  } catch (e) { await Promise.all(stored.map(f => removeUpload(f.storageKey))); return commerceError(e) }
}
