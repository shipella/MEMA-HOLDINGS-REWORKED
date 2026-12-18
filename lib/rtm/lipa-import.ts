/**
 * Aggregation for MEMA's monthly Lipa transaction reports.
 *
 * Expected transaction sheet (as in "FINAL REPORT LIPA NOV 2026.xlsx"):
 * title rows, then a header row containing merchant_code / on_boarded_by /
 * STATUS, followed by one row per merchant account. The latest *_value and
 * *_volume column pair before STATUS is the reporting month.
 *
 * An account is counted qualified when STATUS = QUALIFIED.
 * An HVC account is one with reporting-month value >= TSh 1,000,000 and
 * volume >= 1 (deduplicated per merchant code per agent).
 */

export interface LipaAgentAggregate {
  agentName: string
  normalizedName: string
  qualified: number
  hvc: number
  totalValue: number
  merchants: number
}

export interface LipaMerchantRow {
  merchantCode: string
  agentName: string
  normalizedName: string
  value: number
  volume: number
  qualified: boolean
  isHvc: boolean
}

export interface LipaAggregation {
  agents: LipaAgentAggregate[]
  /** One entry per merchant seen in the file (qualified and/or HVC flagged). */
  merchants: LipaMerchantRow[]
  totalRows: number
  qualifiedRows: number
  hvcRows: number
  headerRowIndex: number
}

/**
 * Weekly dedupe: merchants already counted this month (existingKeys holds
 * "MERCHANTCODE|NORMALIZEDAGENT" or bare merchant codes) are repeats and are
 * not paid again. Returns only the newly-counted merchants.
 */
export function newMerchantsThisMonth(merchants: LipaMerchantRow[], existingKeys: Set<string>): LipaMerchantRow[] {
  return merchants.filter(m => !existingKeys.has(m.merchantCode) && !existingKeys.has(`${m.merchantCode}|${m.normalizedName}`))
}

export const normalizeAgentName = (name: string) =>
  name.trim().toUpperCase().replace(/\s+/g, " ")

const HVC_THRESHOLD = 1_000_000

export function aggregateLipaRows(rows: string[][]): LipaAggregation {
  let headerIdx = -1
  let cols: Record<string, number> = {}
  for (let i = 0; i < rows.length; i++) {
    const cells = rows[i].map(c => (c || "").trim().toLowerCase())
    const merchant = cells.indexOf("merchant_code")
    const agent = cells.indexOf("on_boarded_by")
    if (merchant >= 0 && agent >= 0) {
      headerIdx = i
      const status = cells.indexOf("status")
      let valueCol = -1
      let volumeCol = -1
      for (let c = 0; c < cells.length; c++) {
        if (cells[c].endsWith("_value") && (status < 0 || c < status)) valueCol = c
        if (cells[c].endsWith("_volume") && (status < 0 || c < status)) volumeCol = c
      }
      cols = { merchant, agent, status, value: valueCol, volume: volumeCol }
      break
    }
  }
  if (headerIdx < 0) throw new Error("Transaction header row (merchant_code / on_boarded_by) not found in the uploaded report.")

  const byAgent = new Map<string, LipaAgentAggregate & { hvcMerchants: Set<string> }>()
  const merchantMap = new Map<string, LipaMerchantRow>()
  let totalRows = 0
  let qualifiedRows = 0
  let hvcRows = 0

  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i]
    const merchant = (row[cols.merchant] || "").trim()
    const agentRaw = (row[cols.agent] || "").trim()
    if (!merchant && !agentRaw) continue
    totalRows++
    const agentKey = normalizeAgentName(agentRaw || "UNASSIGNED")
    let agg = byAgent.get(agentKey)
    if (!agg) {
      agg = { agentName: agentRaw || "UNASSIGNED", normalizedName: agentKey, qualified: 0, hvc: 0, totalValue: 0, merchants: 0, hvcMerchants: new Set() }
      byAgent.set(agentKey, agg)
    }
    agg.merchants++
    const value = cols.value >= 0 ? Number(row[cols.value]) || 0 : 0
    const volume = cols.volume >= 0 ? Number(row[cols.volume]) || 0 : 0
    agg.totalValue += value
    const status = cols.status >= 0 ? (row[cols.status] || "").trim().toUpperCase() : ""
    if (status === "QUALIFIED") {
      agg.qualified++
      qualifiedRows++
    }
    if (value >= HVC_THRESHOLD && volume >= 1 && merchant && !agg.hvcMerchants.has(merchant)) {
      agg.hvcMerchants.add(merchant)
      agg.hvc++
      hvcRows++
    }
    if (merchant) {
      const merchantKey = `${merchant}|${agentKey}`
      const prev = merchantMap.get(merchantKey)
      const current: LipaMerchantRow = {
        merchantCode: merchant,
        agentName: agentRaw || "UNASSIGNED",
        normalizedName: agentKey,
        value,
        volume,
        qualified: status === "QUALIFIED" || (prev?.qualified ?? false),
        isHvc: (value >= HVC_THRESHOLD && volume >= 1) || (prev?.isHvc ?? false),
      }
      if (!current.qualified && !current.isHvc) merchantMap.delete(merchantKey)
      else merchantMap.set(merchantKey, current)
    }
  }

  const agents = [...byAgent.values()]
    .map(({ hvcMerchants: _ignored, ...agg }) => agg)
    .sort((a, b) => b.qualified - a.qualified || a.agentName.localeCompare(b.agentName))
  return { agents, merchants: [...merchantMap.values()], totalRows, qualifiedRows, hvcRows, headerRowIndex: headerIdx }
}
