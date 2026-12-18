import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getMobileUser } from "@/lib/mobile/auth"
import { resolveCommissionConfig, fwaTransport, lipaPayout } from "@/lib/rtm/commission"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function GET(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    const params = new URL(request.url).searchParams
    const now = new Date()
    const month = Math.min(12, Math.max(1, Number(params.get("month")) || now.getUTCMonth() + 1))
    const year = Math.min(2100, Math.max(2000, Number(params.get("year")) || now.getUTCFullYear()))
    const [entries, cfgRows] = await Promise.all([
      prisma.commissionLedger.findMany({
        where: { userId: staff.id, periodMonth: month, periodYear: year },
        orderBy: { createdAt: "desc" }, take: 300,
      }),
      prisma.commissionConfig.findMany().catch(() => []),
    ])
    const cfg = resolveCommissionConfig(cfgRows.map(r => ({ key: r.key, value: r.value })))
    const byLine: Record<string, number> = { FWA: 0, SME: 0, LIPA: 0 }
    let gaCount = 0
    let lipaQualified = 0
    let lipaHvc = 0
    for (const e of entries) {
      if (e.line in byLine) byLine[e.line] += Number(e.amount)
      if (e.type === "FWA_SALE") gaCount++
      if (e.type === "LIPA_ACCOUNT") lipaQualified += Math.round(Number(e.baseAmount ?? e.amount) / Math.max(1, cfg.lipaPerQualified))
      if (e.type === "LIPA_HVC") lipaHvc++
    }
    const transport = fwaTransport(gaCount, cfg)
    const lipa = lipaPayout(lipaQualified, lipaHvc, cfg)
    const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7))
    const weekEntries = entries.filter(e => e.type === "LIPA_ACCOUNT" && e.createdAt >= monday)
    const lipaWeekQualified = weekEntries.reduce((sum, e) => sum + Math.round(Number(e.baseAmount ?? e.amount) / Math.max(1, cfg.lipaPerQualified)), 0)
    return json({
      month, year,
      byLine,
      total: Object.values(byLine).reduce((a, b) => a + b, 0),
      gaCount,
      transportProjection: transport.total,
      transportPerGa: transport.perGa,
      lipaQualified,
      lipaWeekQualified,
      lipaBonus: lipa.bonus,
      lipaNextBandAt: lipa.nextBandAt,
      lipaNextBandAmount: lipa.nextBandAmount,
      smeVoucherEligible: entries.some(e => e.line === "SME") || entries.some(e => e.line === "FWA_SALE" || e.type === "FWA_SALE"),
      entries: entries.map(e => ({
        id: e.id, type: e.type, line: e.line, amount: Number(e.amount),
        status: e.status, note: e.note, createdAt: e.createdAt,
        periodLabel: `${e.periodYear}-${String(e.periodMonth).padStart(2, "0")}`,
      })),
    })
  } catch {
    return json({ error: "Database unavailable" }, 503)
  }
}
