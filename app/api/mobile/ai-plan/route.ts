import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/db"
import { getMobileUser } from "@/lib/mobile/auth"
import { getAiKeys } from "@/lib/rtm/ai-settings"
import { fetchGeminiSuggestions, fetchPlacesSuggestions, haversineKm, orderByRoute, scoreOutlets, type AiSuggestion } from "@/lib/rtm/ai-plan"
import { limitedJson, RequestBodyError } from "@/lib/request-body"
import { rateLimit, getClientIp } from "@/lib/rate-limit"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

const input = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusKm: z.number().min(1).max(25).optional(),
})

const outletTypeFor = (s: AiSuggestion) =>
  s.suggestedProduct === "LIPA" ? "LIPA_AGENT" : s.suggestedProduct === "SME" ? "SME" : s.type.slice(0, 40) || "SHOP"

export async function POST(request: Request) {
  try {
    const staff = await getMobileUser(request)
    if (!staff) return json({ error: "Unauthorized" }, 401)
    if (!rateLimit(`mobile-ai-plan:${staff.id}:${getClientIp(request)}`, 10, 60000)) {
      return json({ error: "AI plan generation is limited — please wait a minute and try again." }, 429)
    }
    const parsed = input.safeParse(await limitedJson(request, 4096))
    if (!parsed.success) return json({ error: "Your current location is required to build a work plan." }, 400)
    const { lat, lng } = parsed.data
    const radiusKm = parsed.data.radiusKm ?? 5
    const keys = await getAiKeys().catch(() => ({ geminiKey: null, placesKey: null, enabled: true }))

    let suggestions: AiSuggestion[] = []
    let source: AiSuggestion["source"] = "crm-outlets"

    if (keys.enabled && keys.placesKey) {
      try {
        suggestions = await fetchPlacesSuggestions(keys.placesKey, lat, lng, radiusKm)
        if (suggestions.length) source = "places"
      } catch { /* fall through to Gemini/outlet scoring */ }
    }
    if (!suggestions.length && keys.enabled && keys.geminiKey) {
      try {
        suggestions = await fetchGeminiSuggestions(keys.geminiKey, lat, lng, radiusKm)
        if (suggestions.length) source = "gemini"
      } catch { /* fall through to outlet scoring */ }
    }

    type Stop = AiSuggestion & { outletId: number | null }
    let stops: Stop[] = []

    if (suggestions.length) {
      for (const s of suggestions) {
        let outlet = null
        if (s.placeId) {
          outlet = await prisma.outlet.findUnique({ where: { merchantCode: s.placeId } }).catch(() => null)
        }
        if (!outlet) {
          outlet = await prisma.outlet.findFirst({ where: { name: s.name, assignedUserId: staff.id } }).catch(() => null)
        }
        if (!outlet) {
          outlet = await prisma.outlet.create({
            data: {
              name: s.name, type: outletTypeFor(s), phone: s.phone, address: s.address,
              lat: s.lat, lng: s.lng, merchantCode: s.placeId,
              assignedUserId: staff.id, status: "ACTIVE", source: "AI_SUGGESTION",
            },
          }).catch(() => null)
        } else if (s.phone && !outlet.phone) {
          await prisma.outlet.update({ where: { id: outlet.id }, data: { phone: s.phone } }).catch(() => null)
          outlet = { ...outlet, phone: s.phone }
        }
        stops.push({ ...s, outletId: outlet?.id ?? null })
      }
    } else {
      // Deterministic fallback: score CRM outlets near the agent.
      const [outlets, lastVisits] = await Promise.all([
        prisma.outlet.findMany({
          where: { status: "ACTIVE", lat: { not: null }, lng: { not: null } },
          select: { id: true, name: true, type: true, phone: true, city: true, address: true, lat: true, lng: true, assignedUserId: true },
          take: 300,
        }),
        prisma.visit.groupBy({ by: ["outletId"], _max: { checkInAt: true }, orderBy: { outletId: "asc" }, take: 500 }).catch(() => []),
      ])
      const lastByOutlet = new Map(lastVisits.filter(v => v.outletId !== null).map(v => [v.outletId as number, v._max.checkInAt]))
      const scored = scoreOutlets(
        outlets.map(o => ({ ...o, lastVisitAt: lastByOutlet.get(o.id) ?? null, assigned: o.assignedUserId === staff.id })),
        { lat, lng },
      )
      stops = scored.slice(0, 12).map(s => ({ ...s, outletId: s.outletId }))
      source = "crm-outlets"
    }

    const ordered = orderByRoute({ lat, lng }, stops).slice(0, 12)
    let previous = { lat, lng }
    const plan = ordered.map(s => {
      const distanceKm = haversineKm(previous.lat, previous.lng, s.lat, s.lng)
      previous = s
      return { ...s, distanceKm: Math.round(distanceKm * 100) / 100 }
    })
    return json({ source, generatedAt: new Date().toISOString(), plan })
  } catch (e) {
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return json({ error: "Could not generate your work plan right now. Your assigned outlets are still available in the beat plan." }, 503)
  }
}
