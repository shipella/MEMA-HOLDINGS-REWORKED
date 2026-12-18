import { z } from "zod"

export const merchantInput = z.object({
  name: z.string().trim().transform(s => s.replace(/\s+/g, " ").toUpperCase())
    .pipe(z.string().max(99).regex(/^LIPA [ -~]+$/, "Start with LIPA followed by the account name. Use standard Latin letters, numbers and punctuation.")),
  number: z.string().regex(/^[0-9]{9}$/, "Enter exactly nine digits."),
})
export type Merchant = z.infer<typeof merchantInput>

// TANQR VODACOM.py: nested TIPS fields, followed by CRC-16/CCITT-FALSE.
export function payload(input: Merchant) {
  const {name, number} = merchantInput.parse(input)
  const field = (tag:string, value:string) => tag + String(value.length).padStart(2,"0") + value
  const account = field("00","tz.go.bot.tips")+field("01","02503")+field("02",number)
  const text = "000201010211"+field("26",account)+"5204000053038345802TZ"+field("59",name)
    +field("60","DARESSALAAM")+field("61","11000")+field("62","030800112349070511002")+"6304"
  let crc = 0xffff
  for (const b of new TextEncoder().encode(text)) {
    crc ^= b << 8
    for (let i=0;i<8;i++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff
  }
  return text + crc.toString(16).toUpperCase().padStart(4,"0")
}
