/**
 * AI work-plan engine for MEMA RTM agents.
 *
 * Suggestion sources, in order:
 *  1. Google Places API (New) nearby search (needs a Places-enabled key)
 *  2. Gemini with Google Search grounding (needs a Gemini key)
 *  3. Deterministic scoring of outlets already in the CRM (always available)
 *
 * The route layer persists accepted suggestions as assigned outlets so they
 * appear in the agent's beat plan. Pure helpers (scoring, ordering, parsing)
 * are exported for unit tests.
 */

export type ProductLine = "FWA" | "SME" | "LIPA" | "GENERAL"

export interface AiSuggestion {
  name: string
  type: string
  phone: string | null
  address: string | null
  lat: number
  lng: number
  suggestedProduct: ProductLine
  relevanceScore: number // 0..100
  reason: string
  placeId: string | null
  source: "places" | "gemini" | "crm-outlets"
}

export interface PlanStop extends AiSuggestion {
  outletId: number | null
  distanceKm: number | null
}

const toRad = (deg: number) => (deg * Math.PI) / 180

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)))
}

/** Nearest-neighbour route ordering starting from the agent's position. */
export function orderByRoute<T extends { lat: number; lng: number }>(origin: { lat: number; lng: number }, stops: T[]): T[] {
  const remaining = [...stops]
  const ordered: T[] = []
  let here = origin
  while (remaining.length) {
    let best = 0
    let bestDist = Infinity
    remaining.forEach((s, i) => {
      const d = haversineKm(here.lat, here.lng, s.lat, s.lng)
      if (d < bestDist) { bestDist = d; best = i }
    })
    const [next] = remaining.splice(best, 1)
    ordered.push(next)
    here = next
  }
  return ordered
}

export function suggestProductForPlaceType(primaryType: string | undefined, displayName = ""): ProductLine {
  const t = (primaryType || "").toLowerCase()
  const n = displayName.toLowerCase()
  if (/bank|atm|pharmacy|school|university|hospital|clinic|government|hotel|lodging/.test(t)) return "SME"
  if (/cafe|restaurant|food|bakery|bar/.test(t) || /cafe|restaurant|chipsi|mama lishe|hoteli/.test(n)) return "LIPA"
  if (/electronics|computer|phone|telecom|mobile/.test(t) || /electronics|simu|phone|tecno|infinix|samsung/.test(n)) return "FWA"
  if (/store|shop|supermarket|grocery|market|mini_market|convenience/.test(t) || /duka|shop|market|store|supermarket/.test(n)) return "LIPA"
  if (/gas_station|gym|salon|barber/.test(t)) return "SME"
  return "FWA"
}

export interface ScorableOutlet {
  id: number
  name: string
  type: string
  phone?: string | null
  city: string | null
  address: string | null
  lat: number | null
  lng: number | null
  lastVisitAt: Date | string | null
  assigned: boolean
}

export function scoreOutlets(
  outlets: ScorableOutlet[],
  origin: { lat: number; lng: number },
  now: Date = new Date(),
): (AiSuggestion & { outletId: number; distanceKm: number })[] {
  const scored = outlets
    .filter(o => o.lat !== null && o.lng !== null)
    .map(o => {
      const distanceKm = haversineKm(origin.lat, origin.lng, o.lat as number, o.lng as number)
      const daysSince = o.lastVisitAt ? (now.getTime() - new Date(o.lastVisitAt).getTime()) / 86400000 : null
      let score = 55
      if (daysSince === null) score += 25 // never visited by this network view
      else if (daysSince > 21) score += 20
      else if (daysSince > 7) score += 10
      else if (daysSince < 1) score -= 25 // visited today — deprioritise
      if (o.assigned) score += 10
      score -= Math.min(20, distanceKm * 2)
      const product = suggestProductForPlaceType(o.type === "LIPA_AGENT" ? "cafe" : o.type === "SME" ? "bank" : "store", o.name)
      return {
        outletId: o.id,
        name: o.name,
        type: o.type,
        phone: extractPhone(o.phone) ?? null,
        address: [o.address, o.city].filter(Boolean).join(", ") || null,
        lat: o.lat as number,
        lng: o.lng as number,
        suggestedProduct: (o.type === "LIPA_AGENT" ? "LIPA" : o.type === "SME" ? "SME" : product) as ProductLine,
        relevanceScore: Math.max(0, Math.min(100, Math.round(score))),
        reason: daysSince === null
          ? "Not yet visited — new prospect in your area."
          : `Last visited ${Math.floor(daysSince)} day(s) ago, ${distanceKm.toFixed(1)} km away.`,
        placeId: null,
        source: "crm-outlets" as const,
        distanceKm,
      }
    })
    .filter(s => s.distanceKm <= 25)
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
  return scored
}

/**
 * Extract a plausible phone number from scraped/listing text.
 * Prefers full international (+255…) numbers, then Tanzanian local
 * (0[67]…) numbers, then any long digit sequence. Never invents digits:
 * returns null when nothing phone-shaped is found.
 */
export function extractPhone(text: string | null | undefined): string | null {
  if (!text) return null
  const candidates = [
    /\+255[\s.-]?[67]\d{3}[\s.-]?\d{3}[\s.-]?\d{3}/,
    /\b0[67]\d{8}\b/,
    /\+?\d[\d\s.-]{8,15}\d/,
  ]
  for (const re of candidates) {
    const m = text.match(re)
    if (m) {
      const digits = m[0].replace(/[^\d+]/g, "")
      if (digits.replace(/\D/g, "").length >= 9) return m[0].trim()
    }
  }
  return null
}

/** Extract a JSON array of suggestions from a Gemini text response. */
export function parseGeminiSuggestions(text: string): AiSuggestion[] {
  const start = text.indexOf("[")
  const end = text.lastIndexOf("]")
  if (start < 0 || end <= start) return []
  let parsed: unknown[] = []
  try {
    parsed = JSON.parse(text.slice(start, end + 1)) as unknown[]
  } catch {
    return []
  }
  const out: AiSuggestion[] = []
  for (const item of parsed) {
    if (!item || typeof item !== "object") continue
    const j = item as Record<string, unknown>
    const lat = Number(j.lat)
    const lng = Number(j.lng)
    const name = String(j.name || "").trim()
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) continue
    const productRaw = String(j.suggestedProduct || "").toUpperCase()
    const reason = String(j.reason || "").slice(0, 300)
    const address = j.address ? String(j.address) : null
    out.push({
      name,
      type: String(j.type || "business"),
      phone: extractPhone(String(j.phone || j.phoneNumber || j.contact || j.telephone || "")) ?? extractPhone(`${reason} ${address ?? ""}`),
      address,
      lat, lng,
      suggestedProduct: (["FWA", "SME", "LIPA", "GENERAL"].includes(productRaw) ? productRaw : "FWA") as ProductLine,
      relevanceScore: Math.max(0, Math.min(100, Math.round(Number(j.relevanceScore) || 50))),
      reason: reason || "Suggested from nearby business listings.",
      placeId: j.placeId ? String(j.placeId) : null,
      source: "gemini",
    })
  }
  return out
}

const PLACES_TYPES = ["store", "shopping_mall", "cafe", "restaurant", "bank", "pharmacy", "school", "hospital", "gas_station", "lodging", "electronics_store", "mobile_phone_shop"]

export async function fetchPlacesSuggestions(apiKey: string, lat: number, lng: number, radiusKm: number): Promise<AiSuggestion[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:searchNearby", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.location,places.primaryType,places.rating,places.userRatingCount,places.nationalPhoneNumber,places.internationalPhoneNumber",
    },
    body: JSON.stringify({
      locationRestriction: { circle: { center: { latitude: lat, longitude: lng }, radius: Math.round(radiusKm * 1000) } },
      maxResultCount: 20,
      includedTypes: PLACES_TYPES,
    }),
  })
  if (!res.ok) throw new Error(`Places API failed (${res.status})`)
  const data = await res.json() as { places?: Record<string, unknown>[] }
  const suggestions: AiSuggestion[] = []
  for (const place of data.places ?? []) {
    const loc = (place.location || {}) as Record<string, unknown>
    const pLat = Number(loc.latitude)
    const pLng = Number(loc.longitude)
    const display = (place.displayName || {}) as Record<string, unknown>
    const name = String(display.text || "").trim()
    if (!name || !Number.isFinite(pLat) || !Number.isFinite(pLng)) continue
    const type = String(place.primaryType || "business")
    const rating = Number(place.rating) || 0
    const ratings = Number(place.userRatingCount) || 0
    const product = suggestProductForPlaceType(type, name)
    suggestions.push({
      name,
      type,
      phone: extractPhone(place.internationalPhoneNumber ? String(place.internationalPhoneNumber) : place.nationalPhoneNumber ? String(place.nationalPhoneNumber) : null),
      address: place.formattedAddress ? String(place.formattedAddress) : null,
      lat: pLat, lng: pLng,
      suggestedProduct: product,
      relevanceScore: Math.max(30, Math.min(95, Math.round(50 + rating * 6 + Math.min(15, ratings / 10)))),
      reason: `${type.replace(/_/g, " ")}${rating ? ` · ★${rating}${ratings ? ` (${ratings} reviews)` : ""}` : ""} — likely needs ${product === "LIPA" ? "Lipa Kwa Simu till/payments" : product === "SME" ? "SME Combo bundles" : "FWA internet/devices"}.`,
      placeId: place.id ? String(place.id) : null,
      source: "places",
    })
  }
  return suggestions
}

export async function fetchGeminiSuggestions(apiKey: string, lat: number, lng: number, radiusKm: number): Promise<AiSuggestion[]> {
  const prompt = [
    `You are a route-to-market planner for MEMA Holdings, a Vodacom Tanzania partner selling: FWA routers and monthly internet plans, SME Combo bundles (data/minutes), and Lipa Kwa Simu merchant onboarding.`,
    `Search Google Business listings near latitude ${lat}, longitude ${lng} (within about ${radiusKm} km, in Tanzania). Find real businesses likely to need these products: small shops/dukas (Lipa till + SME), electronics/mobile shops (FWA devices), cafes/restaurants/hotels (Lipa payments), pharmacies, schools, clinics, offices and workshops (SME Combo/FWA).`,
    `Return ONLY a JSON array (no markdown fences, no explanations) of up to 12 objects with keys: name, type, phone, address, lat, lng, suggestedProduct ("FWA"|"SME"|"LIPA"), relevanceScore (0-100), reason (one short sentence). For "phone", copy the business phone number exactly as listed in the listing if one is shown, otherwise null — never invent a number. Use accurate coordinates from the listings; estimate from address only if coordinates are unavailable.`,
  ].join("\n")
  // Attempt order: current model with Google Search grounding (real listings),
  // then the same model without search (grounded-search quota can be 429 on
  // free/demo keys), then the retired-on-new-keys 2.5 model for older keys.
  // gemini-2.5-flash returns 404 for new AI Studio users in 2026.
  const attempts: { model: string; search: boolean }[] = [
    { model: "gemini-3.5-flash-lite", search: true },
    { model: "gemini-3.5-flash-lite", search: false },
    { model: "gemini-2.5-flash", search: true },
    { model: "gemini-2.5-flash", search: false },
  ]
  let lastStatus = 0
  for (const { model, search } of attempts) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        ...(search ? { tools: [{ google_search: {} }] } : {}),
        generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
      }),
    })
    lastStatus = res.status
    if (!res.ok) continue
    const data = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
    const text = (data.candidates?.[0]?.content?.parts ?? []).map(p => p.text || "").join("")
    const parsed = parseGeminiSuggestions(text)
    if (parsed.length) return parsed
  }
  throw new Error(`Gemini failed (${lastStatus})`)
}
