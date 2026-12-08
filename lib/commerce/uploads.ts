import "server-only"
import { randomUUID } from "node:crypto"
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"
import { PDFDocument } from "pdf-lib"
import { CommerceError } from "./server"
import { limitedForm as parseForm } from "@/lib/request-body"

const directory = () => {
  // Runtime storage is provisioned separately; never bundle private uploads.
  const target=path.resolve(/*turbopackIgnore: true*/ process.env.PRIVATE_UPLOAD_DIR || path.join(process.cwd(),"private-uploads"))
  for(const exposed of ["public",".next","images"]) {
    const relative=path.relative(path.join(/*turbopackIgnore: true*/ process.cwd(),exposed),target)
    if(relative===""||(!relative.startsWith(".."+path.sep)&&relative!==".."&&!path.isAbsolute(relative))) {
      throw new CommerceError("Private storage must be outside publicly served directories.",503)
    }
  }
  return target
}
export const MAX_FILE_BYTES = 5 * 1024 * 1024
export const limitedForm = (request: Request, max = 50 * 1024 * 1024) => parseForm(request, max)
export async function storePdfUpload(file: File) {
  if (Buffer.from(await file.slice(0, 5).arrayBuffer()).toString() !== "%PDF-") {
    throw new CommerceError("Choose a valid PDF document.")
  }
  return storeUpload(file)
}
export async function storeUpload(file: File, publicImage = false) {
  if (!file.size || file.size > MAX_FILE_BYTES) throw new CommerceError("Each file must be between 1 byte and 5 MB.", 413)
  let bytes = Buffer.from(await file.arrayBuffer())
  let mime: string
  const png = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  const pdf = bytes.subarray(0, 5).toString() === "%PDF-"
  if (publicImage || png || jpeg) {
    if (!png && !jpeg) throw new CommerceError("Product images must be JPEG or PNG.")
    try {
      const image = sharp(bytes, { limitInputPixels: 25000000 })
      bytes = await image.rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 88 }).toBuffer()
    } catch { throw new CommerceError("The image could not be decoded. Upload a valid JPEG or PNG.") }
    mime = "image/webp"
  } else if (pdf) {
    try { await PDFDocument.load(bytes,{updateMetadata:false}) }
    catch { throw new CommerceError("The PDF is invalid or encrypted. Upload an unencrypted, readable PDF.") }
    mime = "application/pdf"
  }
  else throw new CommerceError("Documents must be valid PDF, JPEG or PNG files.")
  const storageKey = `${randomUUID()}.${mime === "application/pdf" ? "pdf" : "webp"}`
  await mkdir(directory(), { recursive: true })
  await writeFile(path.join(/*turbopackIgnore: true*/ directory(), storageKey), bytes, { flag: "wx", mode: 0o600 })
  return { storageKey, mime, bytes: bytes.byteLength, originalName: file.name.replace(/[^\p{L}\p{N} ._()-]/gu, "").slice(0, 150) || "document", publicImage }
}
export async function removeUpload(key: string) {
  if (/^[a-f0-9-]+\.(pdf|webp)$/.test(key)) await unlink(path.join(/*turbopackIgnore: true*/ directory(), key)).catch(() => {})
}
export async function readUpload(key: string) {
  if (!/^[a-f0-9-]+\.(pdf|webp)$/.test(key)) throw new CommerceError("File unavailable", 404)
  return readFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ directory(), key))
}
