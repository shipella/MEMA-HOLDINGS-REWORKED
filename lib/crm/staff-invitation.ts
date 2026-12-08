import "server-only"
import { createHash, randomBytes } from "node:crypto"
import nodemailer from "nodemailer"

export const invitationDigest = (token: string) => createHash("sha256").update(token).digest("hex")

export function newInvitation() {
  const token = randomBytes(32).toString("base64url")
  return { token, inviteDigest: invitationDigest(token), inviteExpires: new Date(Date.now() + 24 * 60 * 60 * 1000) }
}

export async function sendSmtpMail(to: string, subject: string, text: string) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env
  if (!SMTP_HOST || !SMTP_FROM) return false
  try {
    const mode = process.env.SMTP_SECURE || process.env.SMTP_ENCRYPTION || "tls"
    const secure = mode === "ssl" || mode === "true"
    const mailer = nodemailer.createTransport({
      host: SMTP_HOST, port: Number(SMTP_PORT || (secure ? 465 : 587)), secure,
      requireTLS: mode === "tls", auth: SMTP_USER && SMTP_PASS ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
      connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10000,
    })
    const result = await mailer.sendMail({
      from: { name: process.env.SMTP_FROM_NAME || "MEMA Holdings", address: SMTP_FROM }, to, subject, text,
    })
    return result.accepted.length > 0
  } catch {
    return false
  }
}

export async function sendStaffInvitation(email: string, token: string) {
  const { APP_BASE_URL } = process.env
  if (!APP_BASE_URL) return false
  try {
    const link = new URL("/crm/activate", APP_BASE_URL)
    if (link.protocol !== "https:" && !(link.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(link.hostname))) return false
    link.hash = token
    return sendSmtpMail(email, "Set up your MEMA CRM account",
      `Your MEMA CRM account has been created. Open the one-time link below within 24 hours to set your password. Then sign in and set up two-factor authentication with an authenticator app before opening the CRM.\n\n${link.href}\n\nIf you weren’t expecting this email, contact your MEMA administrator.`)
  } catch {
    return false
  }
}

export async function sendMkulimaAcknowledgement(email: string, customerName: string) {
  const name = customerName.replace(/[\r\n]+/g, " ").trim()
  return sendSmtpMail(email, "M-Kulima inquiry received",
    `Dear Valued ${name},\n\nThank you for reaching out to M-Kulima!\n\nWe have successfully received your inquiry. Our team appreciates your interest and will get back to you as soon as possible.\n\nFor any further assistance, please feel free to contact us.\n\nM-Kulima Team\ntel:+255741201764\nEmpowering Farmers Through Digital Solutions.`)
}
