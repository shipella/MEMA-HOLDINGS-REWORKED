/**
 * MEMA RTM commission engine (pure functions, unit-tested).
 *
 * Structures provided by MEMA Holdings (Dec 2026):
 * - FWA agent commission (% of package sale), by subscription month and
 *   monthly sales band:
 *     M1: 1–9 sales 40% · 10+ 45%
 *     M2: 1–9 sales 45% · 10+ 50%
 *     M3: 1–9 sales 50% · 10+ 55%
 *   GA = gained account (retention: M2/M3 paid while the account is retained).
 * - FWA transport allowance per GA by monthly GA band:
 *     GA 1–10: TSh 5,000/GA · 11–20: 10,000/GA · 21+: 15,000/GA
 * - SME Combo: 30% of the sold package price. Monthly "vocha" (voucher/bonus)
 *   for agents who sell — amount is admin-configurable (default 0 = disabled
 *   until MEMA sets the amount).
 * - Lipa: TSh 15,000 per qualified account per month, plus bonus bands by
 *   monthly qualified-account count (15–20: 50k, 21–25: 65k, 26–30: 85k,
 *   31+: 100k) and TSh 100,000 for an HVC (1+ transaction ≥ TSh 1,000,000).
 *
 * Every rate can be overridden from the CommissionConfig table (CRM
 * Commissions page) without an app release.
 */

export interface FwaBand {
  month: number
  lowPercent: number
  highPercent: number
}

export interface TransportBand {
  min: number
  max: number | null
  perGa: number
}

export interface LipaBonusBand {
  min: number
  max: number | null
  amount: number
}

export interface CommissionSettings {
  fwaBands: FwaBand[]
  fwaBandThreshold: number
  transportBands: TransportBand[]
  smePercent: number
  smeVoucherAmount: number
  lipaPerQualified: number
  lipaBonusBands: LipaBonusBand[]
  lipaHvcAmount: number
  lipaHvcPerAccount: boolean
}

export const commissionDefaults: CommissionSettings = {
  fwaBands: [
    { month: 1, lowPercent: 40, highPercent: 45 },
    { month: 2, lowPercent: 45, highPercent: 50 },
    { month: 3, lowPercent: 50, highPercent: 55 },
  ],
  fwaBandThreshold: 10,
  transportBands: [
    { min: 1, max: 10, perGa: 5000 },
    { min: 11, max: 20, perGa: 10000 },
    { min: 21, max: null, perGa: 15000 },
  ],
  smePercent: 30,
  smeVoucherAmount: 0,
  lipaPerQualified: 15000,
  lipaBonusBands: [
    { min: 15, max: 20, amount: 50000 },
    { min: 21, max: 25, amount: 65000 },
    { min: 26, max: 30, amount: 85000 },
    { min: 31, max: null, amount: 100000 },
  ],
  lipaHvcAmount: 100000,
  lipaHvcPerAccount: false,
}

const roundMoney = (value: number) => Math.round(value)

function num(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

/** Merge DB override rows (key -> JSON value) over the defaults, defensively. */
export function resolveCommissionConfig(rows: { key: string; value: unknown }[]): CommissionSettings {
  const byKey = new Map(rows.map(r => [r.key, r.value]))
  const d = commissionDefaults
  const bands = byKey.get("fwaBands")
  const transport = byKey.get("transportBands")
  const lipaBands = byKey.get("lipaBonusBands")
  return {
    fwaBands: Array.isArray(bands) && bands.length
      ? bands.map((b: any, i) => ({
          month: num(b?.month, i + 1),
          lowPercent: num(b?.lowPercent, d.fwaBands[Math.min(i, 2)].lowPercent),
          highPercent: num(b?.highPercent, d.fwaBands[Math.min(i, 2)].highPercent),
        }))
      : d.fwaBands,
    fwaBandThreshold: num(byKey.get("fwaBandThreshold"), d.fwaBandThreshold),
    transportBands: Array.isArray(transport) && transport.length
      ? transport.map((b: any, i) => ({
          min: num(b?.min, d.transportBands[i]?.min ?? 1),
          max: b?.max === null || b?.max === undefined ? null : num(b.max, null as unknown as number),
          perGa: num(b?.perGa, d.transportBands[i]?.perGa ?? 0),
        }))
      : d.transportBands,
    smePercent: num(byKey.get("smePercent"), d.smePercent),
    smeVoucherAmount: num(byKey.get("smeVoucherAmount"), d.smeVoucherAmount),
    lipaPerQualified: num(byKey.get("lipaPerQualified"), d.lipaPerQualified),
    lipaBonusBands: Array.isArray(lipaBands) && lipaBands.length
      ? lipaBands.map((b: any, i) => ({
          min: num(b?.min, d.lipaBonusBands[i]?.min ?? 0),
          max: b?.max === null || b?.max === undefined ? null : num(b.max, 0),
          perGa: undefined as never,
          amount: num(b?.amount, d.lipaBonusBands[i]?.amount ?? 0),
        })).map(({ min, max, amount }) => ({ min, max, amount }))
      : d.lipaBonusBands,
    lipaHvcAmount: num(byKey.get("lipaHvcAmount"), d.lipaHvcAmount),
    lipaHvcPerAccount: byKey.get("lipaHvcPerAccount") === true,
  }
}

/** FWA commission % for a sale. monthIndex: 1 = first month, 2 = retention M2, 3 = retention M3 (clamped). */
export function fwaPercent(monthIndex: number, monthToDateSales: number, cfg: CommissionSettings = commissionDefaults): number {
  const month = Math.min(3, Math.max(1, Math.floor(monthIndex) || 1))
  const band = cfg.fwaBands.find(b => b.month === month) ?? cfg.fwaBands[cfg.fwaBands.length - 1]
  if (!band) return 0
  return monthToDateSales >= cfg.fwaBandThreshold ? band.highPercent : band.lowPercent
}

export function fwaCommission(amount: number, monthIndex: number, monthToDateSales: number, cfg: CommissionSettings = commissionDefaults): number {
  const gross = amount * fwaPercent(monthIndex, monthToDateSales, cfg) / 100
  return roundMoney(monthIndex === 1 ? gross / 1.17 / 1.18 : gross)
}

export function fwaTransportPerGa(gaCount: number, cfg: CommissionSettings = commissionDefaults): number {
  if (gaCount <= 0) return 0
  const band = cfg.transportBands.find(b => gaCount >= b.min && (b.max === null || gaCount <= b.max))
  return band?.perGa ?? 0
}

export function fwaTransport(gaCount: number, cfg: CommissionSettings = commissionDefaults): { perGa: number; total: number } {
  const perGa = fwaTransportPerGa(gaCount, cfg)
  return { perGa, total: perGa * Math.max(0, Math.floor(gaCount)) }
}

export function smeCommission(amount: number, cfg: CommissionSettings = commissionDefaults): number {
  return roundMoney((amount * cfg.smePercent) / 100)
}

export interface LipaPayout {
  accountPay: number
  bonus: number
  hvcPay: number
  total: number
  nextBandAt: number | null
  nextBandAmount: number | null
}

export function lipaPayout(qualifiedCount: number, hvcCount: number, cfg: CommissionSettings = commissionDefaults): LipaPayout {
  const q = Math.max(0, Math.floor(qualifiedCount))
  const h = Math.max(0, Math.floor(hvcCount))
  const band = cfg.lipaBonusBands.find(b => q >= b.min && (b.max === null || q <= b.max))
  const bonus = band?.amount ?? 0
  const accountPay = q * cfg.lipaPerQualified
  const hvcPay = cfg.lipaHvcPerAccount ? h * cfg.lipaHvcAmount : (h >= 1 ? cfg.lipaHvcAmount : 0)
  const next = cfg.lipaBonusBands.find(b => b.min > q)
  return {
    accountPay,
    bonus,
    hvcPay,
    total: accountPay + bonus + hvcPay,
    nextBandAt: next ? next.min : null,
    nextBandAmount: next ? next.amount : null,
  }
}
