import { SignJWT, jwtVerify } from "jose"
import bcrypt from "bcryptjs"
import { createHmac } from "node:crypto"
import { MFA_WINDOW_SECONDS } from "@/lib/crm/mfa"

const SALT_ROUNDS = 12
const COOKIE_NAME = "crm_session"

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET requires at least 32 characters")
  return new TextEncoder().encode(secret)
}

export type SessionPayload = { userId: number; email: string; credentialVersion?: string; mfaVersion?: string }

type MfaChallenge = { userId: number; credentialVersion: string; generation: string; revision: number; setupApproved?: boolean }
const mfaAudience = "mema-crm-mfa-challenge"

export async function createMfaChallenge(payload: MfaChallenge, expiresAt = Math.floor(Date.now() / 1000) + MFA_WINDOW_SECONDS) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setAudience(mfaAudience)
    .setIssuedAt().setExpirationTime(expiresAt).sign(getSecret())
}

export async function verifyMfaChallenge(token: string) {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"], audience: mfaAudience, requiredClaims: ["exp"] })
    if (typeof payload.userId !== "number" || typeof payload.credentialVersion !== "string" ||
        typeof payload.generation !== "string" || typeof payload.revision !== "number" || typeof payload.exp !== "number") return null
    return { userId: payload.userId, credentialVersion: payload.credentialVersion, generation: payload.generation,
      revision: payload.revision, setupApproved: payload.setupApproved === true, expiresAt: payload.exp }
  } catch { return null }
}

export function credentialVersion(passwordHash: string, sessionVersion = 0): string {
  const version = createHmac("sha256", getSecret()).update("mema-credential-version:").update(passwordHash)
  if (sessionVersion) version.update(`:${sessionVersion}`)
  return version.digest("base64url")
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 12 * 60 * 60,
  path: "/",
}

export async function createToken(payload: SessionPayload): Promise<string> {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("12h")
    .setIssuedAt()
    .sign(getSecret())
  return token
}

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { algorithms: ["HS256"], requiredClaims: ["exp"] })
    if (payload.aud !== undefined) return null
    const userId = payload.userId as number
    const email = payload.email as string
    if (!Number.isSafeInteger(userId) || userId < 1 || typeof email !== "string" || !email.includes("@")) return null
    return {
      userId, email,
      ...(typeof payload.credentialVersion === "string" && { credentialVersion: payload.credentialVersion }),
      ...(typeof payload.mfaVersion === "string" && { mfaVersion: payload.mfaVersion }),
    }
  } catch {
    return null
  }
}

export { COOKIE_NAME }
