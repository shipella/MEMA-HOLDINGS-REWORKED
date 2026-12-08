import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"

const root = process.cwd()
const source = path.join(root, "public", "media", "mema-logo-transparent.png")
const metadata = await sharp(source).metadata()
if (!metadata.width || !metadata.height) throw new Error(`Cannot read ${source}`)

async function squarePng(size, input) {
  const resized = await input.resize(Math.round(size * 0.88), Math.round(size * 0.88), {
    fit: "contain",
    background: { r: 255, g: 255, b: 255, alpha: 0 },
  }).png().toBuffer()
  return sharp({
    create: { width: size, height: size, channels: 4, background: "#ffffff" },
  }).composite([{ input: resized, gravity: "centre" }]).png().toBuffer()
}

const markHeight = Math.round(metadata.height * 0.55)
const fullLogo = () => sharp(source)
const markOnly = () => sharp(source).extract({ left: 0, top: 0, width: metadata.width, height: markHeight })

await mkdir(path.join(root, "public"), { recursive: true })
await writeFile(path.join(root, "public", "icon.png"), await squarePng(512, fullLogo()))
await writeFile(path.join(root, "public", "apple-icon.png"), await squarePng(180, fullLogo()))

const sizes = [16, 24, 32, 48, 64, 128, 256]
const entries = []
const payloads = []
let offset = 6 + sizes.length * 16
for (const size of sizes) {
  const payload = await squarePng(size, size < 48 ? markOnly() : fullLogo())
  payloads.push(payload)
  entries.push({ size, bytes: payload.byteLength, offset })
  offset += payload.byteLength
}

const ico = Buffer.alloc(offset)
ico.writeUInt16LE(0, 0)
ico.writeUInt16LE(1, 2)
ico.writeUInt16LE(sizes.length, 4)
entries.forEach((entry, index) => {
  const at = 6 + index * 16
  ico.writeUInt8(entry.size >= 256 ? 0 : entry.size, at)
  ico.writeUInt8(entry.size >= 256 ? 0 : entry.size, at + 1)
  ico.writeUInt8(0, at + 2)
  ico.writeUInt8(0, at + 3)
  ico.writeUInt16LE(1, at + 4)
  ico.writeUInt16LE(32, at + 6)
  ico.writeUInt32LE(entry.bytes, at + 8)
  ico.writeUInt32LE(entry.offset, at + 12)
})
let cursor = 6 + sizes.length * 16
for (const payload of payloads) {
  payload.copy(ico, cursor)
  cursor += payload.byteLength
}
await writeFile(path.join(root, "public", "favicon.ico"), ico)
console.log("Generated MEMA favicon.ico, icon.png and apple-icon.png")
