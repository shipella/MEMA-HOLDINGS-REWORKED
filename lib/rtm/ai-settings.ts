import "server-only"
import { prisma } from "@/lib/db"
import { encryptMfaSecret, decryptMfaSecret } from "@/lib/crm/mfa"

/**
 * AI provider keys (Gemini / Google Places), managed by an Admin from the
 * CRM Commissions page. Keys are encrypted at rest with CRM_MFA_KEY
 * (same AES-256-GCM helper as TOTP secrets, AAD "0") and never sent to clients.
 * Environment variables GEMINI_API_KEY / GOOGLE_PLACES_API_KEY act as fallback
 * when no DB value is stored.
 */

const AAD_USER = 0

export interface AiSettingsView {
  enabled: boolean
  hasGeminiKey: boolean
  geminiKeyLast4: string | null
  hasPlacesKey: boolean
  placesKeyLast4: string | null
  source: "database" | "environment" | "none"
}

export interface AiKeys {
  geminiKey: string | null
  placesKey: string | null
  enabled: boolean
}

function decrypt(value: string | null | undefined): string | null {
  if (!value) return null
  try {
    return decryptMfaSecret(value, AAD_USER)
  } catch {
    return null
  }
}

export async function getAiKeys(): Promise<AiKeys> {
  const row = await prisma.aiSettings.findUnique({ where: { id: 1 } }).catch(() => null)
  const geminiKey = decrypt(row?.geminiApiKeyEnc) || process.env.GEMINI_API_KEY || null
  const placesKey = decrypt(row?.placesApiKeyEnc) || process.env.GOOGLE_PLACES_API_KEY || null
  return { geminiKey, placesKey, enabled: row?.enabled ?? true }
}

export async function getAiSettingsView(): Promise<AiSettingsView> {
  const row = await prisma.aiSettings.findUnique({ where: { id: 1 } }).catch(() => null)
  const dbGemini = decrypt(row?.geminiApiKeyEnc)
  const dbPlaces = decrypt(row?.placesApiKeyEnc)
  const geminiKey = dbGemini || process.env.GEMINI_API_KEY || null
  const placesKey = dbPlaces || process.env.GOOGLE_PLACES_API_KEY || null
  return {
    enabled: row?.enabled ?? true,
    hasGeminiKey: Boolean(geminiKey),
    geminiKeyLast4: geminiKey ? geminiKey.slice(-4) : null,
    hasPlacesKey: Boolean(placesKey),
    placesKeyLast4: placesKey ? placesKey.slice(-4) : null,
    source: dbGemini || dbPlaces ? "database" : geminiKey || placesKey ? "environment" : "none",
  }
}

export async function saveAiSettings(input: {
  geminiApiKey?: string | null
  placesApiKey?: string | null
  enabled?: boolean
  updatedById: number
}): Promise<AiSettingsView> {
  const update: { updatedById: number; geminiApiKeyEnc?: string | null; placesApiKeyEnc?: string | null; enabled?: boolean } = { updatedById: input.updatedById }
  if (input.geminiApiKey !== undefined) {
    update.geminiApiKeyEnc = input.geminiApiKey ? encryptMfaSecret(input.geminiApiKey, AAD_USER) : null
  }
  if (input.placesApiKey !== undefined) {
    update.placesApiKeyEnc = input.placesApiKey ? encryptMfaSecret(input.placesApiKey, AAD_USER) : null
  }
  if (input.enabled !== undefined) update.enabled = input.enabled
  await prisma.aiSettings.upsert({
    where: { id: 1 },
    create: { id: 1, ...update },
    update,
  })
  return getAiSettingsView()
}
