import { NextResponse } from "next/server"
import { getMobileUser } from "@/lib/mobile/auth"
import { PACKAGES } from "@/lib/data/products"
import { SME_COMBOS } from "@/lib/rtm/catalogue"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function GET(request: Request) {
  const staff = await getMobileUser(request)
  if (!staff) return json({ error: "Unauthorized" }, 401)
  return json({
    fwaPackages: PACKAGES.map(p => ({
      id: p.id, name: p.name.en, speedMbps: p.speedMbps, priceTZS: p.priceTZS,
      bonus: p.bonus, network: p.network,
    })),
    smeCombos: SME_COMBOS,
  })
}
