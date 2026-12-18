import { PDFDocument, StandardFonts, rgb } from "pdf-lib"
import QRCode from "qrcode"
import { payload, type Merchant } from "./tanqr"

export async function merchantPdf(merchant: Merchant, canvas: ArrayBuffer) {
  const doc = await PDFDocument.load(canvas)
  if (doc.getPageCount() !== 2) throw new Error("Expected a two-page TANQR canvas.")
  const page = doc.getPage(0)
  const font = await doc.embedFont(StandardFonts.HelveticaBold)
  const qr = QRCode.create(payload(merchant), {errorCorrectionLevel:"M"}).modules
  const unit = 200.5 / qr.size
  page.drawRectangle({x:106,y:252,width:207.5,height:207.5,color:rgb(1,1,1)})
  // Draw continuous runs of dark modules to keep the QR sharp at print size.
  for (let row=0;row<qr.size;row++) {
    for (let col=0;col<qr.size;) {
      if (!qr.get(row,col)) { col++; continue }
      const start = col
      while (col<qr.size && qr.get(row,col)) col++
      page.drawRectangle({x:109.5+start*unit,y:255.5+(qr.size-row-1)*unit,
        width:(col-start)*unit,height:unit,color:rgb(0,0,0)})
    }
  }
  function line(text:string,y:number,max:number) {
    const size = Math.min(max, 350/font.widthOfTextAtSize(text,1))
    page.drawText(text,{font,size,y,x:209.88-font.widthOfTextAtSize(text,size)/2})
  }
  line(merchant.number,180.6,27)
  line(merchant.name,128,18)
  return doc.save()
}
