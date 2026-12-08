import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto"
import { Secret, TOTP } from "otpauth"

export const mfaRequired = () => process.env.CRM_MFA_REQUIRED === "true"
export const MFA_COOKIE = "crm_mfa_challenge"
export const MFA_WINDOW_SECONDS = 300

function encryptionKey() {
  const encoded = process.env.CRM_MFA_KEY ?? ""
  if (!/^[a-f0-9]{64}$/i.test(encoded)) throw new Error("CRM_MFA_KEY must be a 32-byte hex key")
  return Buffer.from(encoded, "hex")
}

export function encryptMfaSecret(secret: string, userId: number) {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv)
  cipher.setAAD(Buffer.from(String(userId)))
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url")
}

export function decryptMfaSecret(value: string, userId: number) {
  const bytes = Buffer.from(value, "base64url")
  const cipher = createDecipheriv("aes-256-gcm", encryptionKey(), bytes.subarray(0, 12))
  cipher.setAAD(Buffer.from(String(userId)))
  cipher.setAuthTag(bytes.subarray(12, 28))
  return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString("utf8")
}

export function createMfaSecret() { return new Secret({ size: 20 }).base32 }

export function authenticator(secret: string, email: string) {
  return new TOTP({ issuer: "MEMA CRM", label: email, secret: Secret.fromBase32(secret), algorithm: "SHA1", digits: 6, period: 30 })
}

export function authenticatorCounter(secret: string, token: string, now = Date.now()) {
  const delta = authenticator(secret, "").validate({ token, timestamp: now, window: 1 })
  return delta === null ? null : Math.floor(now / 30000) + delta
}

export function newMfaCode() { return randomBytes(10).toString("hex") }

export function mfaCodeDigest(code: string) {
  return createHash("sha256").update(code.trim().toLowerCase()).digest("hex")
}

export function matchesMfaDigest(code: string, expected: string) {
  return timingSafeEqual(Buffer.from(mfaCodeDigest(code), "hex"), Buffer.from(expected, "hex"))
}
