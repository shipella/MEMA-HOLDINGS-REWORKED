/**
 * Minimal in-memory rate-limit guard (per-process).
 * Not for distributed use — sufficient as basic abuse guard for public routes.
 */

const hits = new Map<string, { count: number; resetAt: number }>()

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const entry = hits.get(key)
  if (!entry || now > entry.resetAt) {
    hits.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  entry.count += 1
  return entry.count <= limit
}

export function getClientIp(request: Request): string {
  const xf = request.headers.get("x-forwarded-for")
  if (xf) return xf.split(",")[0]?.trim() || "unknown"
  return request.headers.get("x-real-ip")?.trim() || "unknown"
}

/** Mask a phone for logs: keep first 6 chars, mask rest. */
export function maskPhone(phone: string): string {
  if (!phone) return "****"
  return phone.slice(0, 6) + "****"
}

/** Minimal safe error info for logs — never log full objects / PII. */
export function logErrorInfo(e: unknown): string {
  if (e instanceof Error) return `${e.name}: ${e.message}`.slice(0, 500)
  return String(e).slice(0, 500)
}
