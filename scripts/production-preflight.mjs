import { existsSync, statSync } from "node:fs"
import path from "node:path"

const errors = []
const warnings = []
const root = process.cwd()
const value = (name) => (process.env[name] || "").trim()
const placeholder = (text) => /replace|your[-_]|example|cpanel|localhost.*(real|actual)/i.test(text)

function requireValue(name) {
  const text = value(name)
  if (!text) errors.push(`${name} is required`)
  return text
}

// Required application/database settings.
const databaseUrl = requireValue("DATABASE_URL")
try {
  const url = new URL(databaseUrl)
  if (url.protocol !== "mysql:") errors.push("DATABASE_URL must use mysql://")
  if (!url.hostname || !url.pathname || url.pathname === "/") errors.push("DATABASE_URL must include a host and database name")
  if (placeholder(decodeURIComponent(databaseUrl))) errors.push("DATABASE_URL still contains placeholder values")
} catch {
  errors.push("DATABASE_URL is not a valid URL")
}

const authSecret = requireValue("AUTH_SECRET")
if (authSecret.length < 32) errors.push("AUTH_SECRET must be at least 32 characters")
if (placeholder(authSecret)) errors.push("AUTH_SECRET still contains placeholder values")

const appBaseUrl = requireValue("APP_BASE_URL")
try {
  const url = new URL(appBaseUrl)
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  if (!local && url.protocol !== "https:") errors.push("APP_BASE_URL must use HTTPS in production")
  if (placeholder(appBaseUrl)) errors.push("APP_BASE_URL still contains placeholder values")
} catch {
  errors.push("APP_BASE_URL is not a valid URL")
}

// MFA is required for the production invitation/onboarding flow.
const mfaKey = requireValue("CRM_MFA_KEY")
if (!/^[a-f0-9]{64}$/i.test(mfaKey)) errors.push("CRM_MFA_KEY must be exactly 64 hexadecimal characters")
if (value("CRM_MFA_REQUIRED") && !["true", "false"].includes(value("CRM_MFA_REQUIRED").toLowerCase())) {
  errors.push("CRM_MFA_REQUIRED must be true or false")
}
if (value("CRM_MFA_REQUIRED").toLowerCase() !== "true") {
  warnings.push("CRM_MFA_REQUIRED is not true yet; enable it only after legacy staff enrollment is verified")
}

// Private uploads must not be inside a web-served directory.
const uploadDir = value("PRIVATE_UPLOAD_DIR")
if (!uploadDir) {
  warnings.push("PRIVATE_UPLOAD_DIR is unset; uploads default to <app-root>/private-uploads. Set an absolute private path.")
} else {
  const resolved = path.resolve(uploadDir)
  const served = [path.join(root, "public"), path.join(root, ".next"), path.join(root, "images")]
  if (served.some(dir => resolved === dir || resolved.startsWith(dir + path.sep))) {
    errors.push("PRIVATE_UPLOAD_DIR must be outside public/, .next/ and images/")
  }
  if (path.isAbsolute(uploadDir) === false) warnings.push("PRIVATE_UPLOAD_DIR should be an absolute path")
}

// Optional but production-sensitive settings.
if (value("CATALOGUE_PREVIEW").toLowerCase() === "true") errors.push("CATALOGUE_PREVIEW must not be true in production")
if (value("MEMA_CRM_UI_FIXTURES").toLowerCase() === "true") errors.push("MEMA_CRM_UI_FIXTURES must not be true in production")
const hops = value("TRUSTED_PROXY_HOPS") || "0"
if (!/^\d+$/.test(hops) || Number(hops) > 10) errors.push("TRUSTED_PROXY_HOPS must be an integer from 0 to 10")
if (Number(hops) > 0) warnings.push("TRUSTED_PROXY_HOPS is enabled; only use it when the proxy chain is trusted and cannot be bypassed")

const whatsapp = value("NEXT_PUBLIC_MEMA_WHATSAPP")
if (whatsapp && !/^255\d{9}$/.test(whatsapp.replace(/\D/g, ""))) {
  warnings.push("NEXT_PUBLIC_MEMA_WHATSAPP should be the digits-only international MEMA number")
}

const smtpKeys = ["SMTP_HOST", "SMTP_PORT", "SMTP_FROM"]
const smtpConfigured = smtpKeys.some(key => value(key))
if (smtpConfigured) {
  for (const key of smtpKeys) if (!value(key)) errors.push(`${key} is required when SMTP is configured`)
  const port = Number(value("SMTP_PORT"))
  if (!Number.isInteger(port) || port < 1 || port > 65535) errors.push("SMTP_PORT must be a valid port")
  const mode = (value("SMTP_SECURE") || value("SMTP_ENCRYPTION") || "tls").toLowerCase()
  if (!["tls", "ssl", "none"].includes(mode)) errors.push("SMTP_SECURE must be tls, ssl or none")
  if (mode === "none") warnings.push("SMTP_SECURE=none sends mail without transport encryption; use tls or ssl in production")
  if (value("SMTP_USER") && !value("SMTP_PASS")) errors.push("SMTP_PASS is required when SMTP_USER is set")
} else {
  warnings.push("SMTP is not configured; staff invitation emails will be created but not delivered")
}

if (value("ADMIN_PASSWORD")) {
  warnings.push("ADMIN_PASSWORD is present; remove it after the one-time database seed")
}
if (value("NODE_ENV") && value("NODE_ENV") !== "production") {
  warnings.push("NODE_ENV should be production on the live server")
}

for (const required of ["server.cjs", "package.json", "package-lock.json", "prisma/schema.prisma", "public/media/mema-logo-transparent.png"]) {
  if (!existsSync(path.join(root, required))) errors.push(`Required deployment file is missing: ${required}`)
}
for (const required of ["public/favicon.ico", "public/icon.png", "public/apple-icon.png"]) {
  if (!existsSync(path.join(root, required)) || statSync(path.join(root, required)).size === 0) {
    errors.push(`Site icon is missing or empty: ${required}. Run npm run icons:generate`)
  }
}

for (const warning of warnings) console.log(`WARN ${warning}`)
for (const error of errors) console.error(`ERROR ${error}`)
if (errors.length) {
  console.error(`Production preflight failed with ${errors.length} error(s).`)
  process.exit(1)
}
console.log(`Production preflight passed with ${warnings.length} warning(s). No secret values were printed.`)
