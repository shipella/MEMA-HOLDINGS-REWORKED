function parseOrigin(value: string | null | undefined) {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:" ? url : null
  } catch {
    return null
  }
}

export function sameOrigin(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site")
  if (fetchSite === "cross-site") return false
  const header = request.headers.get("origin")
  if (header === null) return true // Non-browser callers still need credentials.
  const origin = parseOrigin(header)
  if (!origin || origin.origin !== header) return false

  const requestUrl = new URL(request.url)
  if (origin.origin === requestUrl.origin || origin.origin === parseOrigin(process.env.APP_BASE_URL)?.origin) return true

  // A custom Next server can reconstruct request.url from its internal listener.
  // Compare the actual Host, without trusting forwarded authority headers.
  if (origin.host !== request.headers.get("host")?.toLowerCase()) return false
  if (fetchSite === "same-origin") return true
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)
  return loopback && origin.protocol === requestUrl.protocol
}
