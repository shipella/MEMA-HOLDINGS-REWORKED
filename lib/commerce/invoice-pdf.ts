import "server-only"
import { PDFDocument, StandardFonts, rgb } from "pdf-lib"
import { readFile } from "node:fs/promises"
import path from "node:path"
import sharp from "sharp"
import type { SalesInvoice } from "@prisma/client"

/**
 * Invoice PDF in the Vodacom Business template layout (supplied PDF):
 * roundel + red issuer name, INVOICE meta block, pink BALANCE DUE box,
 * BILL TO with red underline, bordered line table, totals + balance box,
 * Via Bank / Via Mobile Payment panel, promo footer band.
 */
const safe = (value: unknown) => String(value ?? "").normalize("NFKD").replace(/[^\x20-\x7E\n]/g, "")
const money = (value: unknown) => `TSh${Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const PW = 595, PH = 842, MX = 42, CW = PW - MX * 2

export async function invoicePdf(invoice: SalesInvoice) {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  let page = pdf.addPage([PW, PH])
  const red = rgb(0.9, 0, 0), ink = rgb(0.09, 0.09, 0.09), grey = rgb(0.35, 0.35, 0.35)
  const pink = rgb(0.992, 0.925, 0.925), line = rgb(0.85, 0.85, 0.85), panel = rgb(0.965, 0.969, 0.976)
  const text = (s: unknown, x: number, y: number, size = 10, heavy = false, color = ink) =>
    page.drawText(safe(s), { x, y, size, font: heavy ? bold : font, color })
  const textRight = (s: unknown, right: number, y: number, size = 10, heavy = false, color = ink) => {
    const str = safe(s)
    page.drawText(str, { x: right - (heavy ? bold : font).widthOfTextAtSize(str, size), y, size, font: heavy ? bold : font, color })
  }
  const wrapped = (s: unknown, width: number, size = 10, heavy = false) => {
    const f = heavy ? bold : font
    const result: string[] = []
    for (const paragraph of safe(s).split("\n")) {
      let lineText = ""
      for (const word of paragraph.split(/\s+/)) {
        for (const part of word.match(/.{1,45}/g) || [""]) {
          if (f.widthOfTextAtSize(`${lineText} ${part}`, size) > width && lineText) { result.push(lineText); lineText = part }
          else lineText = `${lineText} ${part}`.trim()
        }
      }
      result.push(lineText)
    }
    return result
  }

  const issuer = (invoice.issuer || {}) as Record<string, string>
  const balance = Number(invoice.total) - Number(invoice.paid)

  // ---- Header: roundel + issuer (left), INVOICE + meta (right) ----
  try {
    const logo = await pdf.embedPng(await readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), "images", "invoice", "LOGO.png")))
    page.drawImage(logo, { x: MX, y: PH - 98, width: 56, height: 56 })
  } catch { text("V", MX + 14, PH - 82, 34, true, red) }
  text(issuer.name || "MEMA Holdings Ltd", MX + 68, PH - 66, 19, true, red)
  let hy = PH - 86
  for (const l of wrapped(`${issuer.address || ""}\n${issuer.phone || ""}\n${issuer.email || ""}`, 250, 9.5)) {
    if (l) { text(l, MX + 68, hy, 9.5, false, grey); hy -= 13 }
  }

  textRight("INVOICE", PW - MX, PH - 68, 27, true)
  const meta: [string, string][] = [
    ["Invoice #:", invoice.number],
    ["DATE:", invoice.createdAt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })],
    ["DUE:", invoice.due || "On receipt"],
  ]
  let my = PH - 92
  for (const [label, value] of meta) {
    text(label, 340, my, 10.5, true)
    textRight(value, PW - MX, my, 10, false, grey)
    my -= 17
  }

  // Balance due box (top right)
  const boxW = 196, boxH = 52, boxX = PW - MX - boxW, boxY = my - boxH - 2
  page.drawRectangle({ x: boxX, y: boxY, width: boxW, height: boxH, color: pink })
  page.drawRectangle({ x: boxX, y: boxY, width: 4, height: boxH, color: red })
  textRight("BALANCE DUE", PW - MX - 12, boxY + 30, 10, true)
  textRight(money(balance), PW - MX - 12, boxY + 11, 15, true, red)

  let y = boxY - 22
  page.drawLine({ start: { x: MX, y }, end: { x: PW - MX, y }, thickness: 0.8, color: line })
  y -= 34

  // ---- Bill to ----
  const billTitleW = bold.widthOfTextAtSize("BILL TO", 13)
  text("BILL TO", MX, y, 13, true)
  page.drawRectangle({ x: MX, y: y - 5, width: billTitleW, height: 2, color: red })
  y -= 24
  text(invoice.customerName, MX, y, 13, true)
  y -= 18
  for (const l of wrapped(`${invoice.customerAddress || ""}\n${invoice.customerPhone || ""}${invoice.customerEmail ? " · " + invoice.customerEmail : ""}`, 480, 10.5)) {
    if (l.trim()) { text(l, MX + 8, y, 10.5, false, grey); y -= 15 }
  }
  y -= 22

  // ---- Line table ----
  const cols = [
    { x: MX, w: 248, title: "DESCRIPTION", align: "left" as const },
    { x: MX + 248, w: 112, title: "RATE", align: "right" as const },
    { x: MX + 360, w: 52, title: "QTY", align: "right" as const },
    { x: MX + 412, w: 99, title: "AMOUNT", align: "right" as const },
  ]
  const cellText = (s: string, col: typeof cols[number], baseline: number, heavy = false, color = ink) => {
    if (col.align === "right") textRight(s, col.x + col.w - 10, baseline, 10, heavy, color)
    else text(s, col.x + 10, baseline, 10, heavy, color)
  }
  const drawHeader = () => {
    const hh = 26
    for (const c of cols) {
      page.drawRectangle({ x: c.x, y: y - hh + 8, width: c.w, height: hh, borderColor: line, borderWidth: 0.7, color: rgb(0.985, 0.985, 0.985) })
      cellText(c.title, c, y - 9, true)
    }
    y -= hh
  }
  drawHeader()
  const lines = invoice.lines as { description: string; rate: number; quantity: number }[]
  for (const lineItem of lines) {
    const descLines = wrapped(lineItem.description, 228, 10)
    const rowH = Math.max(34, descLines.length * 13 + 16)
    if (y - rowH < 210) {
      page = pdf.addPage([PW, PH]); y = PH - 64
      text(`${invoice.number} - continued`, MX, y, 11, true); y -= 26
      drawHeader()
    }
    const top = y
    for (const c of cols) page.drawRectangle({ x: c.x, y: top - rowH + 8, width: c.w, height: rowH, borderColor: line, borderWidth: 0.7 })
    descLines.forEach((s, i) => text(s, cols[0].x + 10, top - 11 - i * 13, 10))
    cellText(money(lineItem.rate), cols[1], top - 11)
    cellText(String(lineItem.quantity), cols[2], top - 11)
    cellText(money(lineItem.rate * lineItem.quantity), cols[3], top - 11, true)
    y = top - rowH
    y -= 6
  }

  // ---- Totals + balance due ----
  if (y < 250) { page = pdf.addPage([PW, PH]); y = PH - 64 }
  y -= 10
  if (Number(invoice.discount) > 0) { textRight(`Discount: -${money(invoice.discount)}`, PW - MX, y - 4, 10, false, grey); y -= 16 }
  if (Number(invoice.paid) > 0) { textRight(`Recorded payments: ${money(invoice.paid)}`, PW - MX, y - 4, 10, false, grey); y -= 16 }
  page.drawLine({ start: { x: MX + 300, y: y + 10 }, end: { x: PW - MX, y: y + 10 }, thickness: 0.8, color: line })
  textRight("TOTAL", PW - MX - 128, y - 8, 11, true)
  textRight(money(invoice.total), PW - MX, y - 8, 11, true)
  y -= 62
  const b2w = 232, b2x = PW - MX - b2w
  page.drawRectangle({ x: b2x, y, width: b2w, height: 42, color: pink })
  page.drawRectangle({ x: b2x, y, width: 4, height: 42, color: red })
  text("BALANCE DUE", b2x + 14, y + 15, 12, true)
  textRight(money(balance), PW - MX - 12, y + 13, 15, true, red)
  y -= 26

  // ---- Payment methods panel ----
  const bank = (issuer.bank || "").trim(), mobile = (issuer.mobile || "").trim()
  if (bank || mobile) {
    const ph = 88, py = y - ph
    if (py < 130) { page = pdf.addPage([PW, PH]); y = PH - 64 }
    const pTop = y
    page.drawRectangle({ x: MX, y: pTop - ph, width: CW, height: ph, color: panel, borderColor: line, borderWidth: 0.7 })
    const colW = CW / 2 - 40
    let cy = pTop - 26
    let cy2 = pTop - 26
    if (bank) {
      text("Via Bank", MX + 24, cy, 12.5, true, red); cy -= 18
      for (const l of wrapped(bank, colW, 10.5)) { text(l, MX + 24, cy, 10.5, false, grey); cy -= 15 }
    }
    if (mobile) {
      text("Via Mobile Payment", MX + CW / 2 + 16, cy2, 12.5, true, red); cy2 -= 18
      for (const l of wrapped(mobile, colW, 10.5)) { text(l, MX + CW / 2 + 16, cy2, 10.5, false, grey); cy2 -= 15 }
    }
    y = Math.min(cy, cy2) - 14
  }
  if (invoice.notes) {
    for (const l of wrapped(invoice.notes, CW, 9.5)) {
      if (y < 120) { page = pdf.addPage([PW, PH]); y = PH - 64 }
      text(l, MX, y, 9.5, false, grey); y -= 13
    }
    y -= 6
  }
  textRight("This invoice is not a fiscal EFD receipt.", PW - MX, Math.max(y, 96), 8, false, grey)

  // ---- Footer promo band ----
  page.drawRectangle({ x: 0, y: 0, width: PW, height: 78, color: pink })
  page.drawRectangle({ x: 0, y: 76, width: PW, height: 2, color: red })
  try {
    const footBytes = await readFile(path.join(/*turbopackIgnore: true*/ process.cwd(), "images", "invoice", "foot-image.png"))
    const isPng = footBytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
    const isJpeg = footBytes[0] === 0xff && footBytes[1] === 0xd8
    const foot = isPng ? await pdf.embedPng(footBytes)
      : isJpeg ? await pdf.embedJpg(footBytes)
      : await pdf.embedPng(await sharp(footBytes).png().toBuffer())
    const aspect = foot.width / foot.height
    const drawW = Math.min(CW - 40, 62 * aspect)
    const drawH = drawW / aspect
    page.drawImage(foot, { x: (PW - drawW) / 2, y: (78 - drawH) / 2, width: drawW, height: drawH })
  } catch { /* band without artwork still renders */ }

  return pdf.save()
}
