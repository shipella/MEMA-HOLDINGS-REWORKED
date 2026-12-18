import test from "node:test"
import assert from "node:assert/strict"
import { commissionDefaults, fwaCommission, fwaPercent, fwaTransport, smeCommission, lipaPayout, resolveCommissionConfig } from "../lib/rtm/commission"
import { parseSharedStrings, parseSheetRows } from "../lib/rtm/xlsx"
import { aggregateLipaRows, newMerchantsThisMonth } from "../lib/rtm/lipa-import"
import { SME_COMBOS } from "../lib/rtm/catalogue"
import { buildAgentSalesSummary, kpiForPeriod, periodRange } from "../lib/rtm/report"
import { extractPhone, haversineKm, orderByRoute, parseGeminiSuggestions, scoreOutlets, suggestProductForPlaceType } from "../lib/rtm/ai-plan"

test("FWA commission bands follow M1/M2/M3 and the 1-9 vs 10+ split", () => {
  assert.equal(fwaPercent(1, 1), 40)
  assert.equal(fwaPercent(1, 9), 40)
  assert.equal(fwaPercent(1, 10), 45)
  assert.equal(fwaPercent(2, 5), 45)
  assert.equal(fwaPercent(2, 12), 50)
  assert.equal(fwaPercent(3, 3), 50)
  assert.equal(fwaPercent(3, 25), 55)
  assert.equal(fwaPercent(9, 25), 55) // clamped to M3
  assert.equal(fwaCommission(115000, 1, 1), Math.round(46000/1.17/1.18))
  assert.equal(fwaCommission(115000, 1, 9), Math.round(46000/1.17/1.18))
  assert.equal(fwaCommission(115000, 1, 10), Math.round(51750/1.17/1.18))
  assert.equal(fwaCommission(70000, 3, 2), 35000)
})

test("FWA transport allowance is per GA with banded rates", () => {
  assert.deepEqual(fwaTransport(0), { perGa: 0, total: 0 })
  assert.deepEqual(fwaTransport(10), { perGa: 5000, total: 50000 })
  assert.deepEqual(fwaTransport(11), { perGa: 10000, total: 110000 })
  assert.deepEqual(fwaTransport(20), { perGa: 10000, total: 200000 })
  assert.deepEqual(fwaTransport(21), { perGa: 15000, total: 315000 })
})

test("SME commission is 30% of the package price", () => {
  assert.equal(smeCommission(15000), 4500)
  assert.equal(smeCommission(100000), 30000)
  assert.equal(commissionDefaults.smePercent, 30)
})

test("Lipa payout: 15,000 per qualified account plus monthly bonus bands and HVC", () => {
  assert.equal(lipaPayout(0, 0).total, 0)
  assert.equal(lipaPayout(14, 0).bonus, 0)
  assert.equal(lipaPayout(15, 0).bonus, 50000)
  assert.equal(lipaPayout(20, 0).total, 20 * 15000 + 50000)
  assert.equal(lipaPayout(25, 0).bonus, 65000)
  assert.equal(lipaPayout(30, 0).bonus, 85000)
  assert.equal(lipaPayout(31, 0).bonus, 100000)
  assert.equal(lipaPayout(31, 0).nextBandAt, null)
  assert.equal(lipaPayout(10, 0).nextBandAt, 15)
  assert.equal(lipaPayout(10, 0).nextBandAmount, 50000)
  assert.equal(lipaPayout(10, 1).hvcPay, 100000)
  assert.equal(lipaPayout(10, 3).hvcPay, 100000) // once per month by default
})

test("commission config overrides merge over defaults", () => {
  const cfg = resolveCommissionConfig([
    { key: "smePercent", value: 25 },
    { key: "lipaPerQualified", value: 12000 },
    { key: "unknownKey", value: 1 },
  ])
  assert.equal(cfg.smePercent, 25)
  assert.equal(cfg.lipaPerQualified, 12000)
  assert.equal(cfg.lipaHvcAmount, commissionDefaults.lipaHvcAmount)
})

test("SME Combo catalogue matches the supplied price list", () => {
  assert.equal(SME_COMBOS.length, 14)
  assert.ok(SME_COMBOS.some(c => c.id === "sme-integrated-100000" && c.priceTZS === 100000))
  assert.ok(SME_COMBOS.some(c => c.id === "sme-data-15000" && c.priceTZS === 15000))
  assert.ok(SME_COMBOS.every(c => c.priceTZS >= 15000 && c.priceTZS <= 100000))
})

test("XLSX sheet parsing resolves shared strings and columns", () => {
  const shared = parseSharedStrings(`<sst><si><t>merchant_code</t></si><si><t>QUALIFIED</t></si><si><r><t>on_</t></r><r><t>boarded_by</t></r></si></sst>`)
  assert.deepEqual(shared, ["merchant_code", "QUALIFIED", "on_boarded_by"])
  const rows = parseSheetRows(
    `<row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>2</v></c></row>` +
    `<row r="2"><c r="A2"><v>123</v></c><c r="B2" t="s"><v>1</v></c></row>`,
    shared,
  )
  assert.equal(rows[0][0], "merchant_code")
  assert.equal(rows[0][2], "on_boarded_by")
  assert.equal(rows[1][0], "123")
  assert.equal(rows[1][1], "QUALIFIED")
})

test("Lipa aggregation groups qualified accounts and HVCs per agent", () => {
  const rows = [
    ["TRANSACTIONS NOV 1ST-30TH MEMA HOLDINGS LIMITED"],
    [],
    ["merchant_code", "parent_name", "bo_org_name", "creation_date", "on_boarded_msisdn", "on_boarded_by", "October_value", "October_volume", "November_value", "November_volume", "STATUS"],
    ["111", "P", "SHOP A", "46302", "2557", "Agent One", "0", "0", "200500", "8", "QUALIFIED"],
    ["222", "P", "SHOP B", "46302", "2557", "Agent One", "0", "0", "1200000", "3", "QUALIFIED"],
    ["222", "P", "SHOP B dup", "46302", "2557", "Agent One", "0", "0", "1300000", "2", "QUALIFIED"],
    ["333", "P", "SHOP C", "46302", "2557", "agent  one", "0", "0", "50000", "1", ""],
    ["444", "P", "SHOP D", "46302", "2557", "Agent Two", "0", "0", "90000", "2", ""],
  ]
  const agg = aggregateLipaRows(rows)
  assert.equal(agg.totalRows, 5)
  assert.equal(agg.qualifiedRows, 3)
  assert.equal(agg.hvcRows, 1) // merchant 222 deduped
  const one = agg.agents.find(a => a.agentName === "Agent One")!
  assert.equal(one.qualified, 3)
  assert.equal(one.hvc, 1)
  assert.equal(one.merchants, 4)
  const two = agg.agents.find(a => a.agentName === "Agent Two")!
  assert.equal(two.qualified, 0)
  assert.throws(() => aggregateLipaRows([["a", "b"]]), /header row/)
})

test("weekly Lipa imports dedupe merchants already counted this month", () => {
  const rows = [
    ["merchant_code", "bo_org_name", "on_boarded_by", "November_value", "November_volume", "STATUS"],
    ["111", "SHOP A", "Agent One", "200500", "8", "QUALIFIED"],
    ["222", "SHOP B", "Agent One", "1200000", "3", "QUALIFIED"],
    ["555", "SHOP E", "Agent One", "300000", "6", "QUALIFIED"],
  ]
  const agg = aggregateLipaRows(rows)
  assert.equal(agg.merchants.length, 3)
  const existing = new Set(["111", "222|AGENT ONE"])
  const fresh = newMerchantsThisMonth(agg.merchants, existing)
  assert.deepEqual(fresh.map(m => m.merchantCode), ["555"])
  assert.equal(fresh[0].qualified, true)
})

test("agent sales summary aggregates FWA, SME and Lipa per agent", () => {
  const rows = buildAgentSalesSummary(
    [
      { userId: 1, line: "FWA", type: "FWA_SALE", amount: 46000, baseAmount: 115000 },
      { userId: 1, line: "FWA", type: "FWA_TRANSPORT", amount: 10000, baseAmount: 2 },
      { userId: 1, line: "SME", type: "SME_SALE", amount: 15000, baseAmount: 50000 },
      { userId: 1, line: "LIPA", type: "LIPA_ACCOUNT", amount: 30000, baseAmount: 30000 },
      { userId: 2, line: "SME", type: "SME_SALE", amount: 4500, baseAmount: 15000 },
    ],
    [
      { userId: 1, qualified: true, isHvc: false },
      { userId: 1, qualified: true, isHvc: true },
      { userId: 1, qualified: false, isHvc: false },
      { userId: null, qualified: true, isHvc: false },
    ],
    [{ id: 1, name: "Agent One" }, { id: 2, name: "Agent Two" }, { id: 3, name: "Idle Agent" }],
  )
  const one = rows.find(r => r.userId === 1)!
  assert.equal(one.fwaSalesCount, 1)
  assert.equal(one.fwaSalesTzs, 115000)
  assert.equal(one.fwaCommission, 46000)
  assert.equal(one.fwaTransport, 10000)
  assert.equal(one.smeSalesCount, 1)
  assert.equal(one.smeCommission, 15000)
  assert.equal(one.lipaQualified, 2)
  assert.equal(one.lipaAccountPay, 30000)
  assert.equal(one.totalCommission, 46000 + 10000 + 15000 + 30000)
  assert.equal(rows[0].userId, 1) // sorted by total commission desc
  assert.ok(rows.some(r => r.userId === 3 && r.totalCommission === 0))
})

test("report period ranges are EAT days, Mon-Sun weeks and calendar months", () => {
  const daily = periodRange("daily", "2026-12-10")
  assert.equal(daily.start.toISOString(), "2026-12-09T21:00:00.000Z")
  assert.equal(daily.end.getTime() - daily.start.getTime(), 86400000)
  assert.equal(daily.label, "2026-12-10")

  // 2026-12-10 is a Thursday -> week runs Mon 2026-12-07 to Sun 2026-12-13.
  const weekly = periodRange("weekly", "2026-12-10")
  assert.equal(weekly.label, "2026-12-07 to 2026-12-13")
  assert.equal(weekly.end.getTime() - weekly.start.getTime(), 7 * 86400000)

  const monthly = periodRange("monthly", "2026-01-15")
  assert.equal(monthly.label, "2026-01")
  assert.equal(monthly.start.toISOString(), "2025-12-31T21:00:00.000Z")
  assert.equal(monthly.end.toISOString(), "2026-01-31T21:00:00.000Z")
  assert.throws(() => periodRange("daily", "10/12/2026"), /Invalid report date/)
})

test("AI plan helpers: product suggestion, scoring, routing and Gemini parsing", () => {
  assert.equal(suggestProductForPlaceType("cafe"), "LIPA")
  assert.equal(suggestProductForPlaceType("bank"), "SME")
  assert.equal(suggestProductForPlaceType("electronics_store"), "FWA")
  assert.equal(suggestProductForPlaceType("store", "Duka la Mama"), "LIPA")

  const near = haversineKm(-6.8, 39.27, -6.81, 39.27)
  assert.ok(near > 1 && near < 1.3)

  const scored = scoreOutlets(
    [
      { id: 1, name: "New Shop", type: "SHOP", city: "Dar", address: null, lat: -6.801, lng: 39.27, lastVisitAt: null, assigned: true },
      { id: 2, name: "Visited Today", type: "SHOP", city: "Dar", address: null, lat: -6.802, lng: 39.27, lastVisitAt: new Date(), assigned: false },
      { id: 3, name: "Far Away", type: "SHOP", city: "Dar", address: null, lat: -7.5, lng: 39.27, lastVisitAt: null, assigned: false },
    ],
    { lat: -6.8, lng: 39.27 },
    new Date("2026-12-10T08:00:00Z"),
  )
  assert.equal(scored.length, 2) // far outlet excluded (>25 km)
  assert.equal(scored[0].outletId, 1) // never-visited assigned outlet ranks first

  const ordered = orderByRoute({ lat: 0, lng: 0 }, [
    { lat: 0, lng: 0.03 }, { lat: 0, lng: 0.01 }, { lat: 0, lng: 0.02 },
  ])
  assert.deepEqual(ordered.map(s => s.lng), [0.01, 0.02, 0.03])

  const parsed = parseGeminiSuggestions('Here you go [{"name":"Duka One","lat":-6.8,"lng":39.27,"suggestedProduct":"LIPA","relevanceScore":88,"reason":"busy shop"},{"name":"Bad","lat":"x"}]')
  assert.equal(parsed.length, 1)
  assert.equal(parsed[0].suggestedProduct, "LIPA")
  assert.equal(parsed[0].relevanceScore, 88)
})

test("AI phone scraping: listed numbers are captured, numbers are never invented", () => {
  assert.equal(extractPhone("Call +255 712 345 678 for orders"), "+255 712 345 678")
  assert.equal(extractPhone("tel:0712345678"), "0712345678")
  assert.equal(extractPhone("no contact details here"), null)
  assert.equal(extractPhone(null), null)
  const parsed = parseGeminiSuggestions('[{"name":"Duka One","lat":-6.8,"lng":39.27,"suggestedProduct":"LIPA","phone":"+255700111222","reason":"busy shop"},{"name":"No Phone Shop","lat":-6.81,"lng":39.27,"suggestedProduct":"SME","reason":"call 0767 222 333 anytime"}]')
  assert.equal(parsed[0].phone, "+255700111222")
  assert.equal(parsed[1].phone, "0767 222 333")
  const scored = scoreOutlets(
    [{ id: 9, name: "Phone Shop", type: "SHOP", phone: "0712000333", city: "Dar", address: null, lat: -6.801, lng: 39.27, lastVisitAt: null, assigned: true }],
    { lat: -6.8, lng: 39.27 },
    new Date("2026-12-10T08:00:00Z"),
  )
  assert.equal(scored[0].phone, "0712000333")
})

test("KPI status: monthly targets prorated for daily/weekly periods", () => {
  assert.deepEqual(
    kpiForPeriod({ period: "monthly", fwaSales: 5, smeSales: 0, targets: [{ category: "PACKAGES", target: 10 }, { category: "SME", target: 10 }], daysInPeriod: 31, daysInMonth: 31 }),
    { percent: 25, status: "Behind" },
  )
  assert.deepEqual(
    kpiForPeriod({ period: "monthly", fwaSales: 10, smeSales: 10, targets: [{ category: "PACKAGES", target: 10 }, { category: "SME", target: 10 }], daysInPeriod: 31, daysInMonth: 31 }),
    { percent: 100, status: "Target met" },
  )
  // One week into a 30-day month: prorated expectation is ~2.3 of 10.
  const weekly = kpiForPeriod({ period: "weekly", fwaSales: 2, smeSales: 3, targets: [{ category: "PACKAGES", target: 10 }], daysInPeriod: 7, daysInMonth: 30 })
  assert.equal(weekly.status, "On track")
  assert.deepEqual(
    kpiForPeriod({ period: "daily", fwaSales: 0, smeSales: 0, targets: [], daysInPeriod: 1, daysInMonth: 30 }),
    { percent: null, status: "No target set" },
  )
})
