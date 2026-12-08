import { NextResponse } from "next/server"
import { rateLimit, getClientIp } from "@/lib/rate-limit"
import { limitedJson, RequestBodyError } from "@/lib/request-body"
import { z } from "zod"
const input = z.object({ ward: z.string().trim().min(1).max(190), lang: z.string().optional() })
export async function POST(request: Request) {
  if (!rateLimit(`coverage:${getClientIp(request)}`, 30, 3600000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 })
  let body
  try { body = await limitedJson(request, 4096) } catch (error) {
    if (error instanceof RequestBodyError) return NextResponse.json({ error: error.message }, { status: error.status })
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }
  const parsed = input.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Enter your area" }, { status: 400 })
  const { ward, lang } = parsed.data
  return NextResponse.json({
    status: "verification_required", eligible: null, ward,
    message: lang === "sw" ? "Timu ya MEMA itathibitisha huduma kwenye anwani yako. Tuma ombi la ukaguzi." : "Coverage must be verified by the MEMA team at your exact address. Submit a coverage enquiry; this is not a live network check.",
    enquiryUrl: "/contact?product=FIBRE",
  })
}
