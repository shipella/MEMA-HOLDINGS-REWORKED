/**
 * Minimal XLSX reader (ZIP + XML) with no extra dependency.
 * Supports the structure of MEMA's Lipa monthly reports: shared strings,
 * inline strings, plain numbers and dates-as-serials left as numbers.
 */
import { inflateRawSync } from "node:zlib"

interface ZipEntry { method: number; compressedSize: number; localOffset: number; name: string }

function readZipEntries(buf: Buffer): Map<string, Buffer> {
  // Locate End Of Central Directory record.
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  }
  if (eocd < 0) throw new Error("Invalid XLSX file (ZIP directory not found).")
  const count = buf.readUInt16LE(eocd + 10)
  let offset = buf.readUInt32LE(eocd + 16)
  const entries: ZipEntry[] = []
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(offset) !== 0x02014b50) break
    const method = buf.readUInt16LE(offset + 10)
    const compressedSize = buf.readUInt32LE(offset + 20)
    const nameLen = buf.readUInt16LE(offset + 28)
    const extraLen = buf.readUInt16LE(offset + 30)
    const commentLen = buf.readUInt16LE(offset + 32)
    const localOffset = buf.readUInt32LE(offset + 42)
    const name = buf.subarray(offset + 46, offset + 46 + nameLen).toString("utf8")
    entries.push({ method, compressedSize, localOffset, name })
    offset += 46 + nameLen + extraLen + commentLen
  }
  const out = new Map<string, Buffer>()
  for (const e of entries) {
    const lo = e.localOffset
    if (buf.readUInt32LE(lo) !== 0x04034b50) continue
    const nameLen = buf.readUInt16LE(lo + 26)
    const extraLen = buf.readUInt16LE(lo + 28)
    const start = lo + 30 + nameLen + extraLen
    const raw = buf.subarray(start, start + e.compressedSize)
    out.set(e.name, e.method === 8 ? inflateRawSync(raw) : Buffer.from(raw))
  }
  return out
}

const unescapeXml = (s: string) => s
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
  .replace(/&apos;/g, "'").replace(/&amp;/g, "&")

export function parseSharedStrings(xml: string): string[] {
  const out: string[] = []
  for (const match of xml.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
    const texts = [...match[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(m => unescapeXml(m[1]))
    out.push(texts.join(""))
  }
  return out
}

function colIndex(letters: string): number {
  let n = 0
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

/** Parse one worksheet XML into dense string rows (numbers as their raw text). */
export function parseSheetRows(xml: string, sharedStrings: string[]): string[][] {
  const rows: string[][] = []
  for (const rowMatch of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells: string[] = []
    for (const cellMatch of rowMatch[1].matchAll(/<c\s([^>]*)>([\s\S]*?)<\/c>|<c\s([^>]*)\/>|<c>([\s\S]*?)<\/c>/g)) {
      const attrs = cellMatch[1] || cellMatch[3] || ""
      const ref = /r="([A-Z]+)(\d+)"/.exec(attrs)?.[1]
      const type = /t="([^"]+)"/.exec(attrs)?.[1]
      const body = cellMatch[2] ?? cellMatch[4] ?? ""
      let value = ""
      const inline = /<t[^>]*>([\s\S]*?)<\/t>/.exec(body)?.[1]
      const raw = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1]
      if (inline !== undefined && type === "inlineStr") value = unescapeXml(inline)
      else if (raw !== undefined) value = type === "s" ? (sharedStrings[Number(raw)] ?? "") : unescapeXml(raw)
      const idx = ref ? colIndex(ref) : cells.length
      while (cells.length <= idx) cells.push("")
      cells[idx] = value
    }
    rows.push(cells)
  }
  return rows
}

export interface XlsxSheet { name: string; rows: string[][] }

export function parseXlsx(buffer: Buffer): XlsxSheet[] {
  const entries = readZipEntries(buffer)
  const sharedXml = entries.get("xl/sharedStrings.xml")?.toString("utf8") ?? ""
  const shared = sharedXml ? parseSharedStrings(sharedXml) : []
  const workbook = entries.get("xl/workbook.xml")?.toString("utf8") ?? ""
  const names = [...workbook.matchAll(/<sheet[^>]*name="([^"]+)"/g)].map(m => unescapeXml(m[1]))
  const sheets: XlsxSheet[] = []
  for (let i = 1; ; i++) {
    const xml = entries.get(`xl/worksheets/sheet${i}.xml`)?.toString("utf8")
    if (!xml) break
    sheets.push({ name: names[i - 1] ?? `Sheet${i}`, rows: parseSheetRows(xml, shared) })
  }
  if (!sheets.length) throw new Error("No worksheet found in the uploaded file.")
  return sheets
}
