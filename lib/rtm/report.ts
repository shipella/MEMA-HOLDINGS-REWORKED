/**
 * Agent sales-report aggregation (daily / weekly / monthly) across
 * FWA, SME and Lipa, from commission ledger entries + Lipa merchant counts.
 */

export interface LedgerLike {
  userId: number
  line: string
  type: string
  amount: number
  baseAmount: number | null
}

export interface AgentSalesRow {
  userId: number
  userName: string
  fwaSalesCount: number
  fwaSalesTzs: number
  fwaCommission: number
  fwaTransport: number
  fwaRetention: number
  smeSalesCount: number
  smeSalesTzs: number
  smeCommission: number
  smeVoucher: number
  lipaQualified: number
  lipaAccountPay: number
  lipaBonus: number
  lipaHvcPay: number
  totalCommission: number
}

export function buildAgentSalesSummary(
  entries: LedgerLike[],
  lipaMerchants: { userId: number | null; qualified: boolean; isHvc: boolean }[],
  users: { id: number; name: string }[],
): AgentSalesRow[] {
  const rows = new Map<number, AgentSalesRow>()
  const ensure = (id: number, name: string): AgentSalesRow => {
    let row = rows.get(id)
    if (!row) {
      row = {
        userId: id, userName: name,
        fwaSalesCount: 0, fwaSalesTzs: 0, fwaCommission: 0, fwaTransport: 0, fwaRetention: 0,
        smeSalesCount: 0, smeSalesTzs: 0, smeCommission: 0, smeVoucher: 0,
        lipaQualified: 0, lipaAccountPay: 0, lipaBonus: 0, lipaHvcPay: 0, totalCommission: 0,
      }
      rows.set(id, row)
    }
    return row
  }
  for (const u of users) ensure(u.id, u.name)
  const nameOf = new Map(users.map(u => [u.id, u.name]))

  for (const e of entries) {
    const row = ensure(e.userId, nameOf.get(e.userId) || `User ${e.userId}`)
    row.totalCommission += e.amount
    switch (e.type) {
      case "FWA_SALE":
        row.fwaSalesCount++
        row.fwaSalesTzs += e.baseAmount ?? 0
        row.fwaCommission += e.amount
        break
      case "FWA_TRANSPORT":
        row.fwaTransport += e.amount
        break
      case "FWA_RETENTION_M2":
      case "FWA_RETENTION_M3":
        row.fwaRetention += e.amount
        break
      case "SME_SALE":
        row.smeSalesCount++
        row.smeSalesTzs += e.baseAmount ?? 0
        row.smeCommission += e.amount
        break
      case "SME_VOUCHER":
        row.smeVoucher += e.amount
        break
      case "LIPA_ACCOUNT":
        row.lipaAccountPay += e.amount
        break
      case "LIPA_BONUS":
        row.lipaBonus += e.amount
        break
      case "LIPA_HVC":
        row.lipaHvcPay += e.amount
        break
    }
  }
  for (const m of lipaMerchants) {
    if (m.userId === null) continue
    const row = ensure(m.userId, nameOf.get(m.userId) || `User ${m.userId}`)
    if (m.qualified) row.lipaQualified++
  }
  return [...rows.values()].sort((a, b) => b.totalCommission - a.totalCommission || a.userName.localeCompare(b.userName))
}

export type ReportPeriod = "daily" | "weekly" | "monthly"

/**
 * KPI status for a report period. Monthly targets are prorated for
 * daily/weekly periods; each category's attainment is capped at 100% and
 * averaged (same spirit as the leaderboard star rating). PACKAGES and
 * ROUTERS both track FWA sales; SME tracks SME sales.
 */
export function kpiForPeriod(args: {
  period: ReportPeriod
  fwaSales: number
  smeSales: number
  lipaQualified?: number
  targets: { category: string; target: number }[]
  daysInPeriod: number
  daysInMonth: number
}): { percent: number | null; status: string } {
  const factor = args.period === "monthly" || args.daysInMonth <= 0 ? 1 : args.daysInPeriod / args.daysInMonth
  const cats = args.targets.filter(t => Number.isFinite(t.target) && t.target > 0)
  if (!cats.length) return { percent: null, status: "No target set" }
  let attain = 0
  let used = 0
  for (const t of cats) {
    const expected = t.target * factor
    if (expected <= 0) continue
    const actual = t.category === "LIPA" ? args.lipaQualified ?? 0 : t.category === "SME" ? args.smeSales : args.fwaSales
    attain += Math.min(1, Math.max(0, actual / expected))
    used++
  }
  if (!used) return { percent: null, status: "No target set" }
  const percent = Math.round((attain / used) * 100)
  return {
    percent,
    status: percent >= 100 ? "Target met" : percent >= 75 ? "On track" : percent >= 40 ? "In progress" : "Behind",
  }
}

const eatDateStr = (d: Date) => new Date(d.getTime() + 3 * 3600000).toISOString().slice(0, 10)

/** EAT (UTC+3) day range for a report period containing the given EAT date. */
export function periodRange(period: ReportPeriod, dateStr: string): { start: Date; end: Date; label: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) throw new Error("Invalid report date")
  const base = new Date(`${dateStr}T00:00:00+03:00`)
  if (Number.isNaN(base.getTime())) throw new Error("Invalid report date")
  if (period === "daily") {
    return { start: base, end: new Date(base.getTime() + 86400000), label: dateStr }
  }
  if (period === "weekly") {
    // Weekday in EAT (base is 21:00Z the previous day, so shift back +3h).
    const eatDay = new Date(base.getTime() + 3 * 3600000).getUTCDay() // 0=Sun..6=Sat in EAT
    const mondayOffset = (eatDay + 6) % 7
    const start = new Date(base.getTime() - mondayOffset * 86400000)
    const end = new Date(start.getTime() + 7 * 86400000)
    return { start, end, label: `${eatDateStr(start)} to ${eatDateStr(new Date(end.getTime() - 86400000))}` }
  }
  const [y, m] = dateStr.split("-").map(Number)
  const start = new Date(Date.UTC(y, m - 1, 1) - 3 * 3600000)
  const end = new Date(Date.UTC(y, m, 1) - 3 * 3600000)
  return { start, end, label: `${y}-${String(m).padStart(2, "0")}` }
}
