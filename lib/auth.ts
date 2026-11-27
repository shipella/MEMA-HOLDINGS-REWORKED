import { SignJWT, jwtVerify } from "jose"
import bcrypt from "bcryptjs"

const SALT_ROUNDS = 10
const COOKIE_NAME = "crm_session"

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET
  if (!secret) throw new Error("AUTH_SECRET missing — set it in the environment")
  return new TextEncoder().encode(secret)
}

export type SessionPayload = { userId: number; email: string }

export async function createToken(payload: SessionPayload): Promise<string> {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("12h")
    .sign(getSecret())
  return token
}

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret())
    const userId = payload.userId as number
    const email = payload.email as string
    if (typeof userId !== "number" || typeof email !== "string") return null
    return { userId, email }
  } catch {
    return null
  }
}

export { COOKIE_NAME }
