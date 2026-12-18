import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { getStaff, sameOrigin } from "@/lib/crm/session"
import { canAssignTargets, isAdmin } from "@/lib/crm/access"
import { resolveCommissionConfig, fwaCommission, fwaTransport, lipaPayout, type CommissionSettings } from "@/lib/rtm/commission"
import { parseXlsx } from "@/lib/rtm/xlsx"
import { aggregateLipaRows, newMerchantsThisMonth, normalizeAgentName } from "@/lib/rtm/lipa-import"
import { limitedJson, RequestBodyError } from "@/lib/request-body"
import { rateLimit, getClientIp } from "@/lib/rate-limit"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
const failure = () => json({ error: "Database unavailable. Check the MySQL connection and migrations, then retry." }, 503)

async function authorized() {
  const staff = await getStaff()
  if (!staff) return { error: json({ error: "Unauthorized" }, 401) }
  if (!staff.modules.includes("commissions")) return { error: json({ error: "Commissions access required" }, 403) }
  return { staff }
}

const canManageConfig = (role: string) => isAdmin(role) || canAssignTargets(role)

async function loadConfig(): Promise<CommissionSettings> {
  const rows = await prisma.commissionConfig.findMany().catch(() => [])
  return resolveCommissionConfig(rows.map(r => ({ key: r.key, value: r.value })))
}

export async function GET(request: Request) {
  try {
    const { error } = await authorized()
    if (error) return error
    const params = new URL(request.url).searchParams
    const now = new Date()
    const month = Math.min(12, Math.max(1, Number(params.get("month")) || now.getUTCMonth() + 1))
    const year = Math.min(2100, Math.max(2000, Number(params.get("year")) || now.getUTCFullYear()))
    const [config, entries, totals, lipaBatches] = await Promise.all([
      loadConfig(),
      prisma.commissionLedger.findMany({
        where: { periodMonth: month, periodYear: year },
        include: { user: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" }, take: 300,
      }),
      prisma.commissionLedger.groupBy({
        by: ["line"],
        where: { periodMonth: month, periodYear: year },
        _sum: { amount: true },
      }),
      prisma.lipaImportBatch.findMany({
        where: { year, month },
        include: { importedBy: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" }, take: 20,
      }).catch(() => []),
    ])
    const byLine: Record<string, number> = { FWA: 0, SME: 0, LIPA: 0, total: 0 }
    for (const row of totals) {
      const amount = Number(row._sum.amount || 0)
      if (row.line in byLine) byLine[row.line] += amount
      byLine.total += amount
    }
    return json({ config, month, year, byLine, entries, lipaBatches })
  } catch {
    return failure()
  }
}

const configPatch = z.object({
  action: z.literal("config"),
  key: z.string().trim().min(1).max(80),
  value: z.unknown(),
})

const runInput = z.object({
  action: z.literal("run-fwa-monthly"),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2000).max(2100),
})

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403)
    const { staff, error } = await authorized()
    if (error) return error
    if (!rateLimit(`commissions:${staff!.id}:${getClientIp(request)}`, 30, 60000)) return json({ error: "Too many requests" }, 429)
    const body = await limitedJson(request, 64 * 1024)

    const asConfig = configPatch.safeParse(body)
    if (asConfig.success) {
      if (!canManageConfig(staff!.role)) return json({ error: "Only administrators or managers can change commission rates." }, 403)
      const { key, value } = asConfig.data
      await prisma.commissionConfig.upsert({
        where: { key },
        create: { key, value: value as never, label: key },
        update: { value: value as never },
      })
      return json({ saved: true, config: await loadConfig() })
    }

    const asRun = runInput.safeParse(body)
    if (asRun.success) {
      if (!canManageConfig(staff!.role)) return json({ error: "Only administrators or managers can run payouts." }, 403)
      const { month, year } = asRun.data
      const cfg = await loadConfig()
      let created = 0

      // Transport allowance for the selected month: per-GA rate by GA band.
      const saleEntries = await prisma.commissionLedger.findMany({
        where: { type: "FWA_SALE", periodMonth: month, periodYear: year },
        select: { userId: true },
      })
      const gaByUser = new Map<number, number>()
      for (const e of saleEntries) gaByUser.set(e.userId, (gaByUser.get(e.userId) || 0) + 1)
      for (const [userId, ga] of gaByUser) {
        const transport = fwaTransport(ga, cfg)
        if (transport.total <= 0) continue
        const result = await prisma.commissionLedger.createMany({
          data: [{
            userId, line: "FWA", type: "FWA_TRANSPORT", amount: transport.total, baseAmount: ga,
            periodMonth: month, periodYear: year, status: "ESTIMATED",
            referenceType: "MONTHLY_RUN", referenceId: `${year}-${month}`,
            idempotencyKey: `fwa-transport:${year}-${month}:${userId}`,
            note: `${ga} GA × TSh ${transport.perGa.toLocaleString("en-US")}`,
          }],
          skipDuplicates: true,
        })
        created += result.count
      }

      // SME monthly voucher (retention scheme) for agents with any sale this month.
      if (cfg.smeVoucherAmount > 0) {
        const sellers = await prisma.commissionLedger.findMany({
          where: { periodMonth: month, periodYear: year, type: { in: ["SME_SALE", "FWA_SALE"] } },
          select: { userId: true }, distinct: ["userId"],
        })
        for (const s of sellers) {
          const result = await prisma.commissionLedger.createMany({
            data: [{
              userId: s.userId, line: "SME", type: "SME_VOUCHER", amount: cfg.smeVoucherAmount,
              periodMonth: month, periodYear: year, status: "ESTIMATED",
              referenceType: "MONTHLY_RUN", referenceId: `${year}-${month}`,
              idempotencyKey: `sme-voucher:${year}-${month}:${s.userId}`,
              note: "Monthly vocha for agents with a sale this month",
            }],
            skipDuplicates: true,
          })
          created += result.count
        }
      }

      // Retention: M2 payouts for last month's FWA sales, M3 for two months ago.
      const shift = (m: number, y: number, back: number) => {
        const idx = y * 12 + (m - 1) - back
        return { month: (idx % 12) + 1, year: Math.floor(idx / 12) }
      }
      for (const [back, monthIndex] of [[1, 2], [2, 3]] as const) {
        const prior = shift(month, year, back)
        const priorSales = await prisma.commissionLedger.findMany({
          where: { type: "FWA_SALE", periodMonth: prior.month, periodYear: prior.year, baseAmount: { not: null } },
          select: { userId: true, baseAmount: true, referenceId: true, visitId: true },
        })
        for (const sale of priorSales) {
          const base = Number(sale.baseAmount)
          if (!base) continue
          const priorCount = priorSales.filter(s => s.userId === sale.userId).length
          const amount = fwaCommission(base, monthIndex, priorCount, cfg)
          const ref = sale.referenceId || `visit-${sale.visitId}`
          const result = await prisma.commissionLedger.createMany({
            data: [{
              userId: sale.userId, line: "FWA", type: monthIndex === 2 ? "FWA_RETENTION_M2" : "FWA_RETENTION_M3",
              amount, baseAmount: base,
              periodMonth: month, periodYear: year, status: "ESTIMATED",
              referenceType: "VISIT", referenceId: ref, visitId: sale.visitId,
              idempotencyKey: `fwa-retention-m${monthIndex}:${ref}`,
              note: `Retention month ${monthIndex} for ${prior.year}-${String(prior.month).padStart(2, "0")} sale`,
            }],
            skipDuplicates: true,
          })
          created += result.count
        }
      }

      // Lipa month-end: bonus band + HVC from the month's deduplicated merchants.
      const lipaMerchants = await prisma.lipaQualifiedMerchant.findMany({
        where: { periodMonth: month, periodYear: year, userId: { not: null } },
        select: { userId: true, qualified: true, isHvc: true },
      }).catch(() => [])
      const lipaByUser = new Map<number, { qualified: number; hvc: number }>()
      for (const m of lipaMerchants) {
        if (m.userId === null) continue
        const agg = lipaByUser.get(m.userId) || { qualified: 0, hvc: 0 }
        if (m.qualified) agg.qualified++
        if (m.isHvc) agg.hvc++
        lipaByUser.set(m.userId, agg)
      }
      for (const [userId, agg] of lipaByUser) {
        const payout = lipaPayout(agg.qualified, agg.hvc, cfg)
        for (const [type, amount, note] of [
          ["LIPA_BONUS", payout.bonus, `Monthly bonus band for ${agg.qualified} qualified accounts`],
          ["LIPA_HVC", payout.hvcPay, `${agg.hvc} HVC account(s) this month`],
        ] as const) {
          if (amount <= 0) continue
          const result = await prisma.commissionLedger.createMany({
            data: [{
              userId, line: "LIPA", type, amount,
              baseAmount: type === "LIPA_BONUS" ? agg.qualified : agg.hvc,
              periodMonth: month, periodYear: year, status: "ESTIMATED",
              referenceType: "MONTHLY_RUN", referenceId: `${year}-${month}`,
              idempotencyKey: `lipa-${type === "LIPA_BONUS" ? "bonus" : "hvc"}:${year}-${month}:${userId}`,
              note,
            }],
            skipDuplicates: true,
          })
          created += result.count
        }
      }
      return json({ ran: true, created, month, year })
    }

    return json({ error: "Unknown action" }, 400)
  } catch (e) {
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    if (e instanceof SyntaxError) return json({ error: "Invalid JSON" }, 400)
    return failure()
  }
}

const parseDateOnly = (value: FormDataEntryValue | null): Date | null => {
  const s = String(value || "").trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null
  const d = new Date(`${s}T00:00:00.000Z`)
  return Number.isNaN(d.getTime()) ? null : d
}

export async function PUT(request: Request) {
  try {
    if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403)
    const { staff, error } = await authorized()
    if (error) return error
    if (!canManageConfig(staff!.role)) return json({ error: "Only administrators or managers can import Lipa reports." }, 403)
    if (!rateLimit(`lipa-import:${staff!.id}:${getClientIp(request)}`, 10, 60000)) return json({ error: "Too many requests" }, 429)
    const form = await request.formData()
    const file = form.get("file")
    const month = Math.min(12, Math.max(1, Number(form.get("month")) || new Date().getUTCMonth() + 1))
    const year = Math.min(2100, Math.max(2000, Number(form.get("year")) || new Date().getUTCFullYear()))
    const confirm = String(form.get("confirm") || "") === "true"
    const periodTypeRaw = String(form.get("periodType") || "WEEKLY").toUpperCase()
    const periodType = periodTypeRaw === "MONTHLY" ? "MONTHLY" : "WEEKLY"
    const weekStart = parseDateOnly(form.get("weekStart"))
    const weekEnd = parseDateOnly(form.get("weekEnd"))
    if (!(file instanceof File)) return json({ error: "Upload the Lipa weekly report (.xlsx)." }, 400)
    if (file.size > 10 * 1024 * 1024) return json({ error: "Report file must be 10 MB or smaller." }, 400)
    if (!/\.xlsx$/i.test(file.name)) return json({ error: "Please upload an .xlsx report." }, 400)
    if (periodType === "WEEKLY" && confirm && (!weekStart || !weekEnd)) {
      return json({ error: "Choose the week start and end dates before confirming a weekly import." }, 400)
    }

    const sheets = parseXlsx(Buffer.from(await file.arrayBuffer()))
    const sheet = sheets.find(s => s.rows.some(r => r.some(c => c.trim().toLowerCase() === "merchant_code")))
    if (!sheet) return json({ error: "Transaction sheet with merchant_code / on_boarded_by headers not found." }, 400)
    const agg = aggregateLipaRows(sheet.rows)
    const cfg = await loadConfig()

    const users = await prisma.user.findMany({ select: { id: true, name: true, email: true } })
    const byNormalized = new Map(users.map(u => [normalizeAgentName(u.name), u]))

    // Merchants already counted this month (from earlier weekly imports).
    const existing = await prisma.lipaQualifiedMerchant.findMany({
      where: { periodMonth: month, periodYear: year },
      select: { merchantCode: true, agentName: true, qualified: true, isHvc: true },
    }).catch(() => [])
    const existingKeys = new Set<string>()
    for (const m of existing) {
      existingKeys.add(m.merchantCode)
      existingKeys.add(`${m.merchantCode}|${normalizeAgentName(m.agentName)}`)
    }
    const fresh = newMerchantsThisMonth(agg.merchants, existingKeys)
    const freshKeys = new Set(fresh.map(m => `${m.merchantCode}|${m.normalizedName}`))

    const monthTotals = new Map<string, { qualified: number; hvc: number }>()
    for (const m of existing) {
      const key = normalizeAgentName(m.agentName)
      const t = monthTotals.get(key) || { qualified: 0, hvc: 0 }
      if (m.qualified) t.qualified++
      if (m.isHvc) t.hvc++
      monthTotals.set(key, t)
    }
    for (const m of fresh) {
      const t = monthTotals.get(m.normalizedName) || { qualified: 0, hvc: 0 }
      if (m.qualified) t.qualified++
      if (m.isHvc) t.hvc++
      monthTotals.set(m.normalizedName, t)
    }

    const preview = agg.agents.map(a => {
      const user = byNormalized.get(a.normalizedName) || null
      const freshForAgent = fresh.filter(m => m.normalizedName === a.normalizedName)
      const newQualified = freshForAgent.filter(m => m.qualified).length
      const newHvc = freshForAgent.filter(m => m.isHvc).length
      const monthTotal = monthTotals.get(a.normalizedName) || { qualified: 0, hvc: 0 }
      return {
        ...a,
        userId: user?.id ?? null,
        userName: user?.name ?? null,
        matchedEmail: user?.email ?? null,
        newQualified,
        newHvc,
        repeatMerchants: Math.max(0, a.qualified - newQualified),
        monthQualified: monthTotal.qualified,
        monthHvc: monthTotal.hvc,
        weekPay: newQualified * cfg.lipaPerQualified,
        projectedMonthPayout: lipaPayout(monthTotal.qualified, monthTotal.hvc, cfg),
        payout: lipaPayout(a.qualified, a.hvc, cfg),
      }
    })

    if (!confirm) {
      return json({
        preview: true, month, year, periodType,
        weekStart: weekStart?.toISOString().slice(0, 10) ?? null,
        weekEnd: weekEnd?.toISOString().slice(0, 10) ?? null,
        totalRows: agg.totalRows, qualifiedRows: agg.qualifiedRows, hvcRows: agg.hvcRows,
        newMerchants: fresh.length,
        skippedRepeats: agg.merchants.length - fresh.length,
        agents: preview,
      })
    }

    const batch = await prisma.lipaImportBatch.create({
      data: {
        month, year, periodType, weekStart, weekEnd,
        fileName: file.name.slice(0, 200),
        totalRows: agg.totalRows, qualifiedRows: agg.qualifiedRows, hvcRows: agg.hvcRows,
        agentCount: preview.filter(p => p.userId).length,
        importedById: staff!.id,
      },
    })

    if (fresh.length) {
      await prisma.lipaQualifiedMerchant.createMany({
        data: fresh.map(m => ({
          batchId: batch.id,
          userId: byNormalized.get(m.normalizedName)?.id ?? null,
          agentName: m.agentName,
          merchantCode: m.merchantCode,
          valueAmount: m.value,
          volume: m.volume,
          qualified: m.qualified,
          isHvc: m.isHvc,
          periodMonth: month,
          periodYear: year,
        })),
        skipDuplicates: true,
      })
    }

    let created = 0
    for (const p of preview) {
      if (!p.userId || p.newQualified <= 0) continue
      const amount = p.newQualified * cfg.lipaPerQualified
      const result = await prisma.commissionLedger.createMany({
        data: [{
          userId: p.userId, line: "LIPA", type: "LIPA_ACCOUNT", amount, baseAmount: amount,
          periodMonth: month, periodYear: year, status: "ESTIMATED",
          referenceType: "LIPA_IMPORT", referenceId: String(batch.id),
          idempotencyKey: `lipa-week:${batch.id}:${p.userId}:accounts`,
          note: `${p.newQualified} new qualified account(s)${periodType === "WEEKLY" && weekStart ? ` week of ${weekStart.toISOString().slice(0, 10)}` : ""} × TSh ${cfg.lipaPerQualified.toLocaleString("en-US")}`,
        }],
        skipDuplicates: true,
      })
      created += result.count
    }
    void freshKeys
    return json({
      imported: true, batchId: batch.id, created,
      newMerchants: fresh.length,
      skippedRepeats: agg.merchants.length - fresh.length,
      agents: preview,
      unmatched: preview.filter(p => !p.userId).map(p => p.agentName),
    })
  } catch (e) {
    const message = e instanceof Error ? e.message : "Import failed"
    if (/No worksheet|header row|Invalid XLSX|Transaction sheet/.test(message)) return json({ error: message }, 400)
    return failure()
  }
}
