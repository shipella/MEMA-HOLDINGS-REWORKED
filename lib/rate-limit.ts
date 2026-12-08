/**
 * Minimal in-memory rate-limit guard (per-process).
 * Not for distributed use — sufficient as basic abuse guard for public routes.
 */

import { isIP } from "node:net"

const hits = new Map<string, { count: number; resetAt: number }>()
const maxEntries = 10000
let nextSweep = 0

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  if (now >= nextSweep) {
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key)
    }
    nextSweep = now + 60000
  }
  const entry = hits.get(key)
  if (!entry || now >= entry.resetAt) {
    if (!entry && hits.size >= maxEntries) return false
    hits.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  entry.count += 1
  return entry.count <= limit
}

export function getClientIp(request: Request): string {
  const ip = process.env.MEMA_CLIENT_IP_FROM_SERVER === "1" ? request.headers.get("x-mema-client-ip") : null
  return ip && isIP(ip) ? ip : "unknown"
}

/** Mask a phone for logs: keep first 6 chars, mask rest. */
export function maskPhone(phone: string): string {
  if (!phone) return "****"
  return phone.slice(0, 6) + "****"
}

/** Minimal safe error info for logs — never log full objects / PII. */
export function logErrorInfo(e: unknown): string {
  const code = typeof e === "object" && e && "code" in e ? e.code : null
  return typeof code === "string" && /^P\d{4}$/.test(code) ? `Database error (${code})` : "Request failed"
}
