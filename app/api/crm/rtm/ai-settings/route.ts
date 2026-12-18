import { NextResponse } from "next/server"
import { z } from "zod"
import { getStaff, sameOrigin } from "@/lib/crm/session"
import { isAdmin } from "@/lib/crm/access"
import { getAiKeys, getAiSettingsView, saveAiSettings } from "@/lib/rtm/ai-settings"
import { limitedJson, RequestBodyError } from "@/lib/request-body"

export const dynamic = "force-dynamic"
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } })
const failure = () => json({ error: "Database unavailable. Check the MySQL connection and migrations, then retry." }, 503)

async function authorized() {
  const staff = await getStaff()
  if (!staff) return { error: json({ error: "Unauthorized" }, 401) }
  if (!staff.modules.includes("commissions")) return { error: json({ error: "Commissions access required" }, 403) }
  if (!isAdmin(staff.role)) return { error: json({ error: "Only the administrator can manage AI API keys." }, 403) }
  return { staff }
}

export async function GET() {
  try {
    const { error } = await authorized()
    if (error) return error
    return json({ settings: await getAiSettingsView() })
  } catch {
    return failure()
  }
}

const patchInput = z.object({
  geminiApiKey: z.string().trim().max(500).nullable().optional(),
  placesApiKey: z.string().trim().max(500).nullable().optional(),
  enabled: z.boolean().optional(),
})

export async function PATCH(request: Request) {
  try {
    if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403)
    const { staff, error } = await authorized()
    if (error) return error
    const parsed = patchInput.safeParse(await limitedJson(request, 8192))
    if (!parsed.success) return json({ error: parsed.error.issues[0]?.message || "Invalid settings" }, 400)
    const settings = await saveAiSettings({
      // undefined = keep stored key; ""/null = clear it
      geminiApiKey: parsed.data.geminiApiKey === undefined ? undefined : parsed.data.geminiApiKey || null,
      placesApiKey: parsed.data.placesApiKey === undefined ? undefined : parsed.data.placesApiKey || null,
      enabled: parsed.data.enabled,
      updatedById: staff!.id,
    })
    return json({ saved: true, settings })
  } catch (e) {
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return failure()
  }
}

export async function POST(request: Request) {
  try {
    if (!sameOrigin(request)) return json({ error: "Invalid origin" }, 403)
    const { error } = await authorized()
    if (error) return error
    const body = await limitedJson(request, 4096).catch(() => ({}))
    if ((body as { action?: string }).action !== "test") return json({ error: "Unknown action" }, 400)
    const keys = await getAiKeys()
    const testGemini = async () => {
      if (!keys.geminiKey) return { ok: false, detail: "Not configured" }
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=1&key=${encodeURIComponent(keys.geminiKey)}`)
        return res.ok ? { ok: true, detail: "Gemini API reachable" } : { ok: false, detail: `Gemini returned HTTP ${res.status} (check the key)` }
      } catch {
        return { ok: false, detail: "Could not reach Gemini API" }
      }
    }
    const testPlaces = async () => {
      if (!keys.placesKey) return { ok: false, detail: "Not configured (Gemini search will be used instead)" }
      try {
        const res = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Goog-Api-Key": keys.placesKey, "X-Goog-FieldMask": "places.id" },
          body: JSON.stringify({ locationRestriction: { circle: { center: { latitude: -6.8, longitude: 39.27 }, radius: 500 } }, maxResultCount: 1 }),
        })
        return res.ok ? { ok: true, detail: "Places API reachable" } : { ok: false, detail: `Places API returned HTTP ${res.status} (check key + Places API enabled)` }
      } catch {
        return { ok: false, detail: "Could not reach Places API" }
      }
    }
    const [gemini, places] = await Promise.all([testGemini(), testPlaces()])
    return json({ gemini, places })
  } catch (e) {
    if (e instanceof RequestBodyError) return json({ error: e.message }, e.status)
    return failure()
  }
}
