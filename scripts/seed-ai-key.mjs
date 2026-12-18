// Seeds the starter Gemini demo key into ai_settings (encrypted at rest).
// Usage (local or server):  GEMINI_API_KEY=... node --env-file-if-exists=.env scripts/seed-ai-key.mjs
// Requires DATABASE_URL + CRM_MFA_KEY in the environment. The key is never
// printed. Admins can rotate it later from CRM → Commissions → AI work-plan keys.
import { createCipheriv, randomBytes } from "node:crypto"

const key = (process.env.GEMINI_API_KEY || "").trim()
const placesKey = (process.env.GOOGLE_PLACES_API_KEY || "").trim()
if (!key && !placesKey) {
  console.error("Set GEMINI_API_KEY (and optionally GOOGLE_PLACES_API_KEY) before running this script.")
  process.exit(1)
}
const encoded = process.env.CRM_MFA_KEY || ""
if (!/^[a-f0-9]{64}$/i.test(encoded)) {
  console.error("CRM_MFA_KEY must be a 32-byte hex key.")
  process.exit(1)
}
function encrypt(secret) {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(encoded, "hex"), iv)
  cipher.setAAD(Buffer.from("0")) // AAD user id 0 — same as lib/rtm/ai-settings.ts
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url")
}

const { PrismaClient } = await import("@prisma/client")
const prisma = new PrismaClient()
try {
  const data = { enabled: true }
  if (key) data.geminiApiKeyEnc = encrypt(key)
  if (placesKey) data.placesApiKeyEnc = encrypt(placesKey)
  await prisma.aiSettings.upsert({ where: { id: 1 }, create: { id: 1, ...data }, update: data })
  console.log(`AI settings seeded: gemini=${key ? "set" : "unchanged"}, places=${placesKey ? "set" : "unchanged"}, enabled=true`)
} finally {
  await prisma.$disconnect()
}
