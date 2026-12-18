import writeExcelFile from "write-excel-file/node"
import { prisma } from "@/lib/db"
import { getStaff } from "@/lib/crm/session"
import { buildAgentSalesSummary, kpiForPeriod, periodRange, type ReportPeriod } from "@/lib/rtm/report"

export const dynamic = "force-dynamic"

/**
 * Manager Excel sales report: one row per sales agent across FWA, SME and
 * Lipa for a daily / weekly / monthly period (EAT). Query:
 *   ?period=daily|weekly|monthly&date=YYYY-MM-DD
 * `date` is any day inside the period (defaults to today in EAT).
 */
export async function GET(request: Request) {
  try {
    const staff = await getStaff()
    if (!staff) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } })
    if (!staff.modules.includes("commissions") && !staff.modules.includes("reports")) {
      return new Response(JSON.stringify({ error: "Commissions or reports access required" }), { status: 403, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } })
    }
    const params = new URL(request.url).searchParams
    const periodRaw = (params.get("period") || "monthly").toLowerCase()
    const period: ReportPeriod = periodRaw === "daily" || periodRaw === "weekly" ? periodRaw : "monthly"
    const dateStr = params.get("date") || new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10)
    let range: ReturnType<typeof periodRange>
    try {
      range = periodRange(period, dateStr)
    } catch {
      return new Response(JSON.stringify({ error: "Invalid report date (use YYYY-MM-DD)" }), { status: 400, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } })
    }

    const [targetYear, targetMonth] = dateStr.split("-").map(Number)
    const daysInPeriod = Math.max(1, Math.round((range.end.getTime() - range.start.getTime()) / 86400000))
    const daysInMonth = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate()

    const [entries, lipaMerchants, users, visitGroups, attendanceGroups, targetRows] = await Promise.all([
      prisma.commissionLedger.findMany({
        where: { createdAt: { gte: range.start, lt: range.end } },
        select: { userId: true, line: true, type: true, amount: true, baseAmount: true, createdAt: true, note: true, status: true },
        orderBy: { createdAt: "asc" },
        take: 20000,
      }).catch(() => []),
      prisma.lipaQualifiedMerchant.findMany({
        where: { createdAt: { gte: range.start, lt: range.end } },
        select: { userId: true, qualified: true, isHvc: true, agentName: true, merchantCode: true, valueAmount: true },
        take: 20000,
      }).catch(() => []),
      prisma.user.findMany({
        where: { active: true },
        select: {
          id: true, name: true, email: true, phone: true,
          role: { select: { name: true } },
          supervisedTerritories: { select: { name: true } },
          assignedOutlets: { select: { city: true, region: true, territory: { select: { name: true } } }, take: 200 },
        },
        orderBy: { name: "asc" },
      }),
      prisma.visit.groupBy({
        by: ["userId"],
        where: { checkInAt: { gte: range.start, lt: range.end } },
        _count: { _all: true },
      }).catch(() => []),
      prisma.attendanceDay.groupBy({
        by: ["userId"],
        where: { date: { gte: range.start, lt: range.end } },
        _count: { _all: true },
      }).catch(() => []),
      prisma.target.findMany({
        where: { month: targetMonth, year: targetYear },
        select: { userId: true, category: true, target: true },
      }).catch(() => []),
    ])

    const rows = buildAgentSalesSummary(
      entries.map(e => ({ userId: e.userId, line: e.line, type: e.type, amount: Number(e.amount), baseAmount: e.baseAmount === null ? null : Number(e.baseAmount) })),
      lipaMerchants.map(m => ({ userId: m.userId, qualified: m.qualified, isHvc: m.isHvc })),
      users.map(u => ({ id: u.id, name: u.name })),
    )
    const userInfo = new Map(users.map(u => [u.id, u]))
    const visitsByUser = new Map(visitGroups.map(v => [v.userId, v._count._all]))
    const attendanceByUser = new Map(attendanceGroups.map(a => [a.userId, a._count._all]))

    // Every active Sales Agent is listed (including zero-activity agents, so
    // managers can see who still needs follow-up), plus anyone else with
    // sales/visits in the period.
    const filteredRows = rows.filter(r => {
      const info = userInfo.get(r.userId)
      return info?.role.name === "Sales Agent" || r.totalCommission !== 0 || r.lipaQualified > 0 || (visitsByUser.get(r.userId) || 0) > 0
    })
    const displayRows = filteredRows.length ? filteredRows : rows

    const targetsByUser = new Map<number, { category: string; target: number }[]>()
    for (const t of targetRows) {
      const list = targetsByUser.get(t.userId) || []
      list.push({ category: t.category, target: Number(t.target) })
      targetsByUser.set(t.userId, list)
    }
    const locationOf = (u: (typeof users)[number] | undefined): string => {
      if (!u) return "—"
      const supervised = [...new Set((u.supervisedTerritories ?? []).map(t => t.name).filter(Boolean))]
      if (supervised.length) return supervised.join(", ")
      const territories = [...new Set((u.assignedOutlets ?? []).map(o => o.territory?.name).filter(Boolean) as string[])]
      if (territories.length) return territories.join(", ")
      const places = [...new Set((u.assignedOutlets ?? []).map(o => [o.city, o.region].filter(Boolean).join(" · ")).filter(Boolean))]
      return places.slice(0, 3).join("; ") || "—"
    }

    const header = { fontWeight: "bold" as const, color: "#FFFFFF", fill: "#1B4A42", align: "center" as const }
    const sheet = (
      name: string,
      headers: string[],
      dataRows: (string | number | Date | null)[][],
    ) => ({
      sheet: name,
      stickyRowsCount: 1,
      dateFormat: "yyyy-mm-dd hh:mm",
      columns: headers.map(h => ({ width: Math.min(24, Math.max(13, h.length + 2)) })),
      data: [
        headers.map(value => ({ value, ...header })),
        ...dataRows.map(r => r.map(value => ({ value: value ?? "" }))),
      ],
    })

    const summaryRows = displayRows.map(r => {
      const info = userInfo.get(r.userId)
      const kpi = kpiForPeriod({
        period, fwaSales: r.fwaSalesCount, smeSales: r.smeSalesCount, lipaQualified: r.lipaQualified,
        targets: targetsByUser.get(r.userId) || [], daysInPeriod, daysInMonth,
      })
      return [
        r.userName,
        info?.phone || "",
        locationOf(info),
        info?.email || "",
        info?.role.name || "",
        r.fwaSalesCount, r.fwaSalesTzs, r.fwaCommission, r.fwaTransport, r.fwaRetention,
        r.smeSalesCount, r.smeSalesTzs, r.smeCommission, r.smeVoucher,
        r.lipaQualified, r.lipaAccountPay, r.lipaBonus, r.lipaHvcPay,
        r.totalCommission,
        kpi.status, kpi.percent,
        visitsByUser.get(r.userId) || 0,
        attendanceByUser.get(r.userId) || 0,
      ]
    })

    const totals = displayRows.reduce(
      (acc, r) => ({
        fwaCount: acc.fwaCount + r.fwaSalesCount, fwaTzs: acc.fwaTzs + r.fwaSalesTzs, fwaComm: acc.fwaComm + r.fwaCommission + r.fwaTransport + r.fwaRetention,
        smeCount: acc.smeCount + r.smeSalesCount, smeTzs: acc.smeTzs + r.smeSalesTzs, smeComm: acc.smeComm + r.smeCommission + r.smeVoucher,
        lipaQ: acc.lipaQ + r.lipaQualified, lipaPay: acc.lipaPay + r.lipaAccountPay + r.lipaBonus + r.lipaHvcPay,
        total: acc.total + r.totalCommission,
      }),
      { fwaCount: 0, fwaTzs: 0, fwaComm: 0, smeCount: 0, smeTzs: 0, smeComm: 0, lipaQ: 0, lipaPay: 0, total: 0 },
    )

    const workbook = [
      {
        sheet: "Report details",
        columns: [{ width: 28 }, { width: 80 }],
        data: [
          ["MEMA Holdings — Agent sales report (Excel)"],
          ["Period type", period],
          ["Period", range.label],
          ["Period start (EAT)", range.start.toISOString()],
          ["Period end (EAT, exclusive)", range.end.toISOString()],
          ["Generated by", `${staff.name} <${staff.email}>`],
          ["Generated at (UTC)", new Date().toISOString()],
          ["FWA sales (count)", totals.fwaCount],
          ["FWA sales value (TSh)", totals.fwaTzs],
          ["FWA commission incl. transport & retention (TSh)", totals.fwaComm],
          ["SME sales (count)", totals.smeCount],
          ["SME sales value (TSh)", totals.smeTzs],
          ["SME commission incl. vocha (TSh)", totals.smeComm],
          ["Lipa qualified accounts", totals.lipaQ],
          ["Lipa pay incl. bonus & HVC (TSh)", totals.lipaPay],
          ["Total commission — all lines (TSh)", totals.total],
          ["Agents listed", displayRows.length],
          ["KPI basis", "CRM monthly targets for the report month, prorated for daily/weekly periods. PACKAGES/ROUTERS track FWA sales; SME tracks SME sales; LIPA tracks qualified merchants. Category attainment is capped at 100% and averaged."],
          ["Note", "Commission is taken from the CRM commission ledger for the period. Lipa qualified counts come from weekly Lipa imports labelled QUALIFIED. FWA transport/retention and SME vocha appear after the monthly run in Commissions."],
        ].map(r => r.map(value => ({ value }))),
      },
      sheet("Agent summary", [
        "Agent name", "Phone number", "Working location", "Email", "Role",
        "FWA sales (count)", "FWA sales value (TSh)", "FWA commission (TSh)", "FWA transport (TSh)", "FWA retention (TSh)",
        "SME sales (count)", "SME sales value (TSh)", "SME commission (TSh)", "SME vocha (TSh)",
        "Lipa qualified accounts", "Lipa account pay (TSh)", "Lipa bonus (TSh)", "Lipa HVC (TSh)",
        "Total commission (TSh)", "KPI status", "KPI attainment (%)", "Visits in period", "Days attended",
      ], summaryRows),
      sheet("Ledger detail", [
        "Date (UTC)", "Agent", "Line", "Type", "Amount TSh", "Base amount TSh", "Status", "Note",
      ], entries.map(e => [
        e.createdAt,
        userInfo.get(e.userId)?.name || `User ${e.userId}`,
        e.line, e.type, Number(e.amount), e.baseAmount === null ? null : Number(e.baseAmount), e.status, e.note || "",
      ])),
      sheet("Lipa merchants", [
        "Agent (CRM user)", "Agent name in file", "Merchant code", "Qualified", "HVC", "Value TSh",
      ], lipaMerchants.map(m => [
        m.userId ? (userInfo.get(m.userId)?.name || `User ${m.userId}`) : "UNMATCHED",
        m.agentName, m.merchantCode, m.qualified ? "YES" : "NO", m.isHvc ? "YES" : "NO",
        m.valueAmount === null ? null : Number(m.valueAmount),
      ])),
    ]

    const buffer = await writeExcelFile(workbook as never).toBuffer()
    const safeLabel = range.label.replace(/[^0-9-]/g, "-").replace(/-+/g, "-")
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="mema-agent-sales-${period}-${safeLabel}.xlsx"`,
      },
    })
  } catch {
    return new Response(JSON.stringify({ error: "Could not build the sales report. Check the database connection and retry." }), { status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } })
  }
}
