import { z } from "zod"
import { validateMpesaPhone } from "../store/cart"
const text = (max = 190) => z.string().trim().max(max)
const name = text(120).min(1, "Name is required")
const phone = text(30).refine(v => validateMpesaPhone(v).valid, "Enter a valid Tanzanian mobile number")
  .transform(v => validateMpesaPhone(v).normalized!)
const plan = z.enum(["M2M", "LIPA", "M-KULIMA", "FIBRE", "FWA", "SME"])
export const enquirySchema = z.object({
  name, phone, planType: plan,
  email: z.union([z.literal(""), z.email().max(190)]).optional().default(""),
  packageSelected: text(200).optional().default(""),
  location: text(500).optional().default(""),
})
export const leadInput = enquirySchema.extend({
  status: z.enum(["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"]).default("NEW"),
})
export const opportunityInput = z.object({
  name, phone, productType: z.enum(["FWA", "M2M", "LIPA", "MKULIMA"]),
  region: text(120).optional().default(""),
  businessType: text(120).optional().default(""),
  cropType: text(120).optional().default(""),
  estimatedVolume: text(120).optional().default(""),
})
export const caseInput = z.object({ name, phone, reason: text(190).min(1), feedback: text(190).optional().default("") })
export const invoiceInput = z.object({
  leadId: z.coerce.number().int().positive(), requestedPlan: text(190).min(1),
  surveyType: z.enum(["FIBER", "MICROWAVE"]).default("FIBER"),
  amount: z.coerce.number().finite().positive().max(1_000_000_000),
})
export const creditInput = z.object({
  leadId: z.coerce.number().int().positive(), amount: z.coerce.number().finite().positive().max(1_000_000_000),
  paymentRef: text(120).min(1), paymentMethod: z.enum(["M-Pesa", "Bank", "Cash"]), description: text(190).optional(),
})
export const accountInput = z.object({ leadId: z.coerce.number().int().positive(), vodacomAccount: text(100).regex(/^V[A-Z0-9]{3,99}$/, "Use a Vodacom account starting with V") })
export const targetInput = z.object({
  userId: z.number().int().positive(),
  category: z.enum(["PACKAGES", "ROUTERS", "SME", "LIPA"]),
  month: z.string().regex(/^(20[2-9]\d|2100)-(0[1-9]|1[0-2])$/, "Choose a month from 2020 to 2100."),
  target: z.number().int().positive().max(1_000_000),
})
export const knowledgeInput = z.object({
  title: name, category: text(80).min(1), description: text(190).optional().default(""),
})
export function canManageAll(role: string) { return ["admin", "sales manager", "business manager"].includes(role.toLowerCase()) }
export function csvCell(value: unknown) {
  let text = String(value ?? "")
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text = "'" + text
  return `"${text.replaceAll('"', '""')}"`
}
