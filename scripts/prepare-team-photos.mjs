// Builds professional circular-ready headshots (white background) for the
// Company page team grid from the supplied portraits in images/.
// Members without a source file yet get an elegant monogram placeholder;
// drop a photo at images/team/<slug>.jpg|png and re-run this script.
import sharp from "sharp"
import { existsSync } from "node:fs"

const OUT = name => `public/media/team-${name}.webp`
const SIZE = 800

async function squareCrop(file, yBias = 0) {
  const img = sharp(file).rotate()
  const m = await img.metadata()
  const size = Math.min(m.width, m.height)
  const left = Math.round((m.width - size) / 2)
  const top = Math.round((m.height - size) * yBias)
  return img.extract({ left, top, width: size, height: size }).resize(SIZE, SIZE).raw().toBuffer({ resolveWithObject: true })
}

async function onWhite({ data, info }) {
  const photo = await sharp(data, { raw: info }).png().toBuffer()
  return sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: "#ffffff" } })
    .composite([{ input: photo }]).webp({ quality: 90 })
}

async function floodWhite(raw) {
  // Edge-connected flood fill: background touching the frame border becomes
  // transparent (feathered), the person stays intact. Composite on white.
  const { data, info } = await sharp(raw.data, { raw: raw.info }).ensureAlpha().raw().toBuffer({ resolveWithObject: true }).then(r => r)
  const { width: w, height: h } = info
  const ch = info.channels
  const mask = new Uint8Array(w * h)
  const dist = (a, b) => Math.hypot(data[a] - data[b], data[a + 1] - data[b + 1], data[a + 2] - data[b + 2])
  const queue = []
  const push = i => { if (!mask[i]) { mask[i] = 1; queue.push(i) } }
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }
  for (let head = 0; head < queue.length; head++) {
    const idx = queue[head], x = idx % w, y = Math.floor(idx / w), a = idx * ch
    const tryPush = n => { if (!mask[n] && dist(a, n * ch) < 30) push(n) }
    if (x > 0) tryPush(idx - 1)
    if (x < w - 1) tryPush(idx + 1)
    if (y > 0) tryPush(idx - w)
    if (y < h - 1) tryPush(idx + w)
  }
  for (let i = 0; i < w * h; i++) {
    if (mask[i]) data[i * ch + 3] = 0
    else {
      // Feather: soften pixels neighbouring the removed background.
      const x = i % w, y = Math.floor(i / w)
      const nearBg = (x > 0 && mask[i - 1]) || (x < w - 1 && mask[i + 1]) || (y > 0 && mask[i - w]) || (y < h - 1 && mask[i + w])
      if (nearBg) data[i * ch + 3] = Math.round(data[i * ch + 3] * 0.55)
    }
  }
  return onWhite({ data, info })
}

const treatments = {
  flood: floodWhite,
  // Already-transparent cutout: composite straight onto white.
  alpha: raw => onWhite(raw),
  // White/light studio background already: whiten near-white pixels, keep the rest.
  whiten: async raw => {
    const { data, info } = raw
    for (let i = 0; i < data.length; i += info.channels) {
      const mn = Math.min(data[i], data[i + 1], data[i + 2])
      if (mn > 165) {
        const t = Math.min(1, (mn - 165) / 70)
        data[i] = Math.round(data[i] + (255 - data[i]) * t)
        data[i + 1] = Math.round(data[i + 1] + (255 - data[i + 1]) * t)
        data[i + 2] = Math.round(data[i + 2] + (255 - data[i + 2]) * t)
      }
    }
    return onWhite({ data, info })
  },
  // Neema's portrait has a solid blue backdrop: chroma-key it to white.
  chromaBlue: async raw => {
    const { data, info } = raw
    const ch = info.channels
    for (let i = 0; i < data.length; i += ch) {
      const r = data[i], g = data[i + 1], b = data[i + 2]
      const blueness = b - Math.max(r, g)
      if (b > 110 && blueness > 18) {
        const a = Math.max(0, Math.min(1, (42 - blueness) / 24))
        if (ch === 4) data[i + 3] = Math.round(data[i + 3] * a)
        else if (a < 0.5) { data[i] = 255; data[i + 1] = 255; data[i + 2] = 255 }
      }
    }
    return onWhite({ data, info })
  },
}

const members = [
  { slug: "michael-kitilizo", file: "images/MICHAEL KITULIZO- MANAGING DIRECTOR.png", mode: "alpha", y: 0 },
  { slug: "mustafa-maulid", file: "images/MUSTAFA MAULID-SALES MANAGER.png", mode: "whiten", y: 0 },
  { slug: "mbuva-meja", file: "images/MBUVA MEJA- M2M LEAD.png", mode: "whiten", y: 0.1 },
  { slug: "neema-shelutete", file: "images/NEEMA SHULETETE-LIPA LEAD.png", mode: "chromaBlue", y: 0 },
  { slug: "brian-shipella", file: "images/BRIAN SHIPELLA-LIPA SUPERVISOR.png", mode: "alpha", y: 0 },
  { slug: "loveness-kowero", file: "images/LOVENESS KOWERO-AGRI LEAD.png", mode: "whiten", y: 0 },
  { slug: "fransisca-soka", file: "images/FRANSICA SOKA-AGRI SALE EXECUTIVE.png", mode: "whiten", y: 0 },
  { slug: "felister-samba", initials: "FS", mode: "flood", y: 0.05 },
  { slug: "elizabeth-makoi", initials: "EM", mode: "flood", y: 0.05 },
]

for (const member of members) {
  const dropped = ["jpg", "jpeg", "png", "webp"].map(ext => `images/team/${member.slug}.${ext}`).find(existsSync)
  const file = dropped || member.file
  if (file && existsSync(file)) {
    const raw = await squareCrop(file, member.y ?? 0)
    await treatments[member.mode || "whiten"](raw).then(pipe => pipe.toFile(OUT(member.slug)))
    console.log("photo    ", member.slug, "<-", file)
  } else {
    const svg = `<svg width="${SIZE}" height="${SIZE}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#f4f4f4"/><text x="50%" y="54%" font-family="Arial, sans-serif" font-size="300" font-weight="600" fill="#8a8a8a" text-anchor="middle" dominant-baseline="middle">${member.initials}</text></svg>`
    await sharp(Buffer.from(svg)).webp({ quality: 90 }).toFile(OUT(member.slug))
    console.log("monogram ", member.slug, "(drop photo at images/team/" + member.slug + ".jpg to replace)")
  }
}
