import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { getMobileUser } from "@/lib/mobile/auth"
import { resolveCommissionConfig, fwaCommission, smeCommission } from "@/lib/rtm/commission"
import { limitedJson, RequestBodyError } from "@/lib/request-body"
import { rateLimit, getClientIp } from "@/lib/rate-limit"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

const visitInput = z.object({
  syncId: z.string().trim().min(8).max(64),
  outletId: z.number().int().positive().nullable().optional(),
  checkInAt: z.string().datetime(),
  checkOutAt: z.string().datetime().nullable().optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  outcome: z.string().trim().min(1).max(60),
  productLine: z.enum(["FWA", "SME", "LIPA", "GENERAL"]).default("GENERAL"),
  packageRef: z.string().trim().max(100).nullable().optional(),
  packageName: z.string().trim().max(200).nullable().optional(),
  saleAmount: z.number().min(0).max(1_000_000_000).nullable().optional(),
  notes: z.string().max(3000).nullable().optional(),
})
const pingInput = z.object({
  syncId: z.string().trim().min(8).max(64),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  accuracy: z.number().min(0).max(100000).nullable().optional(),
  capturedAt: z.string().datetime(),
})
const input = z.object({
  visits: z.array(visitInput).max(200).default([]),
  pings: z.array(pingInput).max(500).default([]),
})

export async function POST(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    if (!rateLimit(`mobile-visits:${staff.id}:${getClientIp(request)}`, 120, 60000)) return json({ error: "Too many requests" }, 429)
    const parsed = input.safeParse(await limitedJson(request, 512 * 1024))
    if (!parsed.success) return json({ error: parsed.error.issues[0]?.message || "Invalid sync payload" }, 400)
    const { visits, pings } = parsed.data

    let accepted = 0
    const acceptedSyncIds: string[] = []
    let commissionCreated = 0
    const cfgRows = await prisma.commissionConfig.findMany().catch(() => [])
    const cfg = resolveCommissionConfig(cfgRows.map(r => ({ key: r.key, value: r.value })))

    const fwaMonths = new Map<number,Set<number>>()
    const eatOffset = 3 * 60 * 60 * 1000
    for (const v of visits) {
      const existing = await prisma.visit.findUnique({ where: { syncId: v.syncId } })
      if (existing && existing.userId !== staff.id) continue
      if (v.outletId) {
        const outlet = await prisma.outlet.findFirst({ where: { id: v.outletId, assignedUserId: staff.id }, select: { id: true } })
        if (!outlet) continue
      }
      const visit = existing && existing.userId === staff.id
        ? existing
        : await prisma.visit.upsert({
            where: { syncId: v.syncId },
            create: {
              syncId: v.syncId, userId: staff.id, outletId: v.outletId ?? null,
               productLine: v.productLine, outcome: v.productLine === "LIPA" && v.outcome === "QUALIFIED_ACCOUNT" ? "ONBOARDING_COMPLETED" : v.outcome,
              checkInAt: new Date(v.checkInAt), checkOutAt: v.checkOutAt ? new Date(v.checkOutAt) : null,
              lat: v.lat ?? null, lng: v.lng ?? null,
              packageRef: v.packageRef ?? null, packageName: v.packageName ?? null,
               saleAmount: v.productLine === "LIPA" ? null : v.saleAmount ?? null, notes: v.notes ?? null,
            },
            update: {},
          })
      if (visit.userId !== staff.id) continue
      accepted++
      acceptedSyncIds.push(v.syncId)

      const amount = visit.saleAmount === null ? 0 : Number(visit.saleAmount)
      if (visit.outcome === "SALE" && amount > 0 && (visit.productLine === "FWA" || visit.productLine === "SME")) {
        if (visit.productLine === "FWA") {
          const local = new Date(visit.checkInAt.getTime()+eatOffset)
          const month = Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),1)
          const ids = fwaMonths.get(month) ?? new Set<number>()
          fwaMonths.set(month,ids.add(visit.id))
          continue
        }
        const at = visit.checkInAt
        const commission = smeCommission(amount, cfg)
        const created = await prisma.commissionLedger.createMany({
          data: [{
            userId: staff.id, visitId: visit.id,
            line: visit.productLine,
            type: "SME_SALE",
            amount: commission, baseAmount: amount,
            periodMonth: at.getUTCMonth() + 1, periodYear: at.getUTCFullYear(),
            status: "ESTIMATED",
            referenceType: "VISIT", referenceId: v.syncId,
            idempotencyKey: `visit:${v.syncId}:commission`,
            note: v.packageName || null,
          }],
          skipDuplicates: true,
        })
        commissionCreated += created.count
      }
    }

    // Late offline uploads can move a different sale across the tenth-sale boundary.
    for (const [month,ids] of fwaMonths) {
      const day = new Date(month)
      const until = Date.UTC(day.getUTCFullYear(), day.getUTCMonth()+1, 1)
      commissionCreated += await prisma.$transaction(async tx => {
        const sales = await tx.visit.findMany({
          where: { userId: staff.id, productLine: "FWA", outcome: "SALE", saleAmount: { gt: 0 },
            checkInAt: { gte: new Date(month-eatOffset), lt: new Date(until-eatOffset) } },
          orderBy: [{checkInAt:"asc"}, {id:"asc"}], select: {id:true, saleAmount:true,syncId:true,packageName:true},
        })
        const amounts = new Map(sales.map((s,i)=>[s.id, fwaCommission(Number(s.saleAmount),1,i+1,cfg)]))
        const created = await tx.commissionLedger.createMany({
          data:sales.filter(s=>ids.has(s.id)).map(s=>({
            userId:staff.id,visitId:s.id,line:"FWA",type:"FWA_SALE",status:"ESTIMATED",
            amount:amounts.get(s.id)!,baseAmount:Number(s.saleAmount),
            periodMonth:day.getUTCMonth()+1,periodYear:day.getUTCFullYear(),
            referenceType:"VISIT",referenceId:s.syncId,idempotencyKey:`visit:${s.syncId}:commission`,note:s.packageName,
          })),skipDuplicates:true,
        })
        const entries = await tx.commissionLedger.findMany({
          where: {userId:staff.id, type:"FWA_SALE", status:"ESTIMATED", visitId:{in:[...amounts.keys()]}},
          select:{id:true,visitId:true,amount:true},
        })
        for (const e of entries) {
          const amount = amounts.get(e.visitId!)
          if (amount !== undefined && amount !== Number(e.amount))
            await tx.commissionLedger.updateMany({where:{id:e.id,status:"ESTIMATED"},data:{amount}})
        }
        return created.count
      }, { isolationLevel:"Serializable", timeout:15000 })
    }

    let pingsAccepted = 0
    if (pings.length) {
      const created = await prisma.gpsPing.createMany({
        data: pings.map(p => ({
          syncId: p.syncId, userId: staff.id, lat: p.lat, lng: p.lng,
          accuracy: p.accuracy ?? null, capturedAt: new Date(p.capturedAt),
        })),
        skipDuplicates: true,
      })
      pingsAccepted = created.count
    }
    return json({ accepted, acceptedSyncIds, commissionCreated, pingsAccepted })
  } catch (e) {
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return json({ error: "Database unavailable" }, 503)
  }
}
