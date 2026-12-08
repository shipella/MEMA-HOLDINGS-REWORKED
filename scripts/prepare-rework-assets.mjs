import sharp from "sharp"
import { readdir, mkdir, writeFile, copyFile } from "node:fs/promises"
import path from "node:path"

await mkdir("public/media", { recursive: true })
await mkdir("docs/rework", { recursive: true })
const sources = []
for (const dir of ["images", "images/LIPA", "images/MKULIMA", "images/FWA", "images/FIBER"]) {
  for (const name of await readdir(dir)) {
    if (/\.(png|jpe?g|webp)$/i.test(name)) sources.push(path.join(dir, name))
  }
}
const tiles = []
for (const [index, file] of sources.entries()) {
  const img = await sharp(file).rotate().resize(180, 120, { fit: "contain", background: "#f1f1ef" }).png().toBuffer()
  const label = Buffer.from(`<svg width="200" height="34"><rect width="200" height="34" fill="white"/><text x="8" y="21" font-size="11" fill="black">${index}: ${path.basename(file).replace(/[&<>"]/g, "").slice(0, 24)}</text></svg>`)
  tiles.push({ input: img, left: (index % 6) * 200 + 10, top: Math.floor(index / 6) * 158 })
  tiles.push({ input: label, left: (index % 6) * 200, top: Math.floor(index / 6) * 158 + 120 })
}
await sharp({ create: { width: 1200, height: Math.ceil(sources.length / 6) * 158, channels: 3, background: "#eee" } }).composite(tiles).jpeg().toFile("docs/rework/asset-contact-sheet.jpg")
await writeFile("docs/rework/assets.json", JSON.stringify(sources, null, 2))
console.log(`Indexed ${sources.length} supplied images`)
const selected = {
  "mema-logo": 30, "router-5g": 7, "router-4g": 5, "router-atel": 10,
  "lipa-hero": 62, "lipa-merchant": 66, "lipa-shopping": 64,
  "kulima-hero": 86, "kulima-meeting": 82, "kulima-field": 75,
  "team-office": 35, "director": 31, "sales-manager": 32, "operations": 29,
  "mpesa": 44, "lipa-till": 70, "mkulima-logo": 71,
}
for (const [name, index] of Object.entries(selected)) {
  await sharp(sources[index]).rotate().resize({ width: name.includes("logo") ? 400 : 1600, withoutEnlargement: true })
    .webp({ quality: 85 }).toFile(`public/media/${name}.webp`)
}
// Text-free crop of the supplied merchant campaign; do not overlay new type on old ad copy.
await sharp("images/LIPA/5.jpg").rotate()
  .extract({ left: 420, top: 170, width: 660, height: 740 })
  .webp({ quality: 90 }).toFile("public/media/lipa-cinematic.webp")
// Extract supplied router artwork, retaining the real device/logo rather than
// putting a complete promotional flyer inside each product tile.
for (const [slug, source, top] of [
  ["gl738", "GL738.jpeg", 145], ["k12", "ZTE K12.jpeg", 75],
  ["ld571", "ATEL LD 571.jpeg", 45], ["nokia", "NOKIA 5G FASTMILE.jpeg", 45],
  ["mc888", "ZTE MC888.jpeg", 45],
]) {
  const { data, info } = await sharp(path.join("images", source)).resize(864, 808, { fit: "fill" })
    .extract({ left: 65, top, width: 415, height: 680 - top }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  // Edge-connected red only: the enclosed red Vodacom logo stays untouched.
  const seen = new Uint8Array(info.width * info.height)
  const queue = []
  const visit = (x, y) => {
    const index = y * info.width + x
    if (x < 0 || y < 0 || x >= info.width || y >= info.height || seen[index]) return
    seen[index] = 1
    const i = index * 4
    if (data[i] > data[i + 1] * 1.25 && data[i] > data[i + 2] * 1.25) queue.push(index)
  }
  for (let x = 0; x < info.width; x++) { visit(x, 0); visit(x, info.height - 1) }
  for (let y = 0; y < info.height; y++) { visit(0, y); visit(info.width - 1, y) }
  for (let p = 0; p < queue.length; p++) {
    const index = queue[p], x = index % info.width, y = Math.floor(index / info.width)
    data[index * 4 + 3] = 0
    visit(x - 1, y); visit(x + 1, y); visit(x, y - 1); visit(x, y + 1)
  }
  await sharp(data, { raw: info }).trim().resize(700, 700, { fit: "contain", background: "#00000000" })
    .webp({ quality: 90 }).toFile(`public/media/product-${slug}.webp`)
}
await copyFile("images/LIPA/Lipa kwa simu_3.mp4", "public/media/lipa-story.mp4")
await sharp("images/hi-vodacom-x25-max.png").resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 92 }).toFile("public/media/x25-showcase.webp")
await sharp("images/LOGO.png").resize({ width: 180, withoutEnlargement: true }).webp({ quality: 92 }).toFile("public/media/vodacom-partner.webp")
await sharp("images/NB216 ROUTER.webp").rotate().resize({ width: 900, withoutEnlargement: true }).webp({ quality: 90 }).toFile("public/media/product-nb216.webp")
await sharp("images/invoice/foot-image.png").rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 88 }).toFile("public/media/invoice-foot.webp")

// Transparent MEMA logo (source already has alpha) + white monochrome variant
// for dark/red surfaces, so no white box is ever visible around the mark.
await sharp("images/MEMA LOGO.png").trim().resize({ width: 900, withoutEnlargement: true })
  .png().toFile("public/media/mema-logo-transparent.png")
{
  const { data, info } = await sharp("images/MEMA LOGO.png").trim().resize({ width: 900, withoutEnlargement: true })
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += info.channels) { data[i] = 255; data[i + 1] = 255; data[i + 2] = 255 }
  await sharp(data, { raw: info }).png().toFile("public/media/mema-logo-white.png")
}
// M-Kulima cooperative engagement gallery (CircularGallery on /m-kulima).
for (const [n, file] of [
  "WhatsApp Image 2026-12-05 at 23.17.29.jpeg",
  "WhatsApp Image 2026-12-05 at 23.17.30.jpeg",
  "WhatsApp Image 2026-12-05 at 23.17.31.jpeg",
  "WhatsApp Image 2026-12-05 at 23.17.33 (1).jpeg",
  "WhatsApp Image 2026-12-05 at 23.17.34 (1).jpeg",
  "WhatsApp Image 2026-12-05 at 23.17.34 (2).jpeg",
  "WhatsApp Image 2026-12-05 at 23.17.35.jpeg",
  "WhatsApp Image 2026-12-05 at 23.17.30 (1).jpeg",
  "WhatsApp Image 2026-12-05 at 23.17.29 (2).jpeg",
  "WhatsApp Image 2026-12-05 at 23.17.35 (1).jpeg",
].entries()) {
  await sharp(path.join("images/MKULIMA", file)).rotate().resize({ width: 1200, withoutEnlargement: true })
    .webp({ quality: 86 }).toFile(`public/media/kulima-gallery-${String(n + 1).padStart(2, "0")}.webp`)
}
