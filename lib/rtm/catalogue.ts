/**
 * SME Combo bundles (Vodacom SME, TSh incl. tax, 30-day validity) for the
 * RTM field app and CRM. FWA packages come from lib/data/products PACKAGES.
 * SME commission is 30% of the sold package price (see lib/rtm/commission.ts).
 */

export interface SmeCombo {
  id: string
  name: string
  priceTZS: number
  detail: string
}

const integrated: [number, number, number][] = [
  // [price, all-network minutes, data GB] — SMS 100 for all, 30 days
  [15000, 500, 7], [20000, 1000, 10], [30000, 1500, 20], [50000, 2000, 50],
  [60000, 3000, 60], [75000, 5000, 80], [100000, 8000, 120],
]
const dataOnly: [number, number][] = [
  // [price, data GB] — 30 days
  [15000, 10], [20000, 15], [30000, 30], [50000, 60],
  [60000, 75], [75000, 100], [100000, 150],
]

export const SME_COMBOS: SmeCombo[] = [
  ...integrated.map(([price, minutes, gb]) => ({
    id: `sme-integrated-${price}`,
    name: `SME Combo Integrated — TSh ${price.toLocaleString("en-US")}`,
    priceTZS: price,
    detail: `${minutes.toLocaleString("en-US")} minutes (all networks) · ${gb} GB data · 100 SMS · 30 days`,
  })),
  ...dataOnly.map(([price, gb]) => ({
    id: `sme-data-${price}`,
    name: `SME Combo Data — TSh ${price.toLocaleString("en-US")}`,
    priceTZS: price,
    detail: `${gb} GB data · 30 days`,
  })),
]
