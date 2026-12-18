import { z } from "zod"
import { PRODUCTS, PACKAGES, FIBRE_TIERS, type IProduct } from "@/lib/data/products"
import { validateMpesaPhone } from "@/lib/store/cart"
import { availabilityOverrides } from "./availability"

export const productInput = z.object({
  id: z.string().min(1).max(100).optional(),
  slug: z.string().min(2).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.object({ en: z.string().trim().min(2).max(180), sw: z.string().trim().max(180).default("") }),
  description: z.string().trim().max(6000).default(""),
  category: z.enum(["fwa", "fibre", "sme", "m2m"]),
  kind: z.enum(["DEVICE", "PLAN"]),
  billingPeriod: z.enum(["once", "month"]),
  priceTZS: z.number().int().min(0).max(1000000000),
  image: z.string().max(300).regex(/^\/(?:media\/[a-zA-Z0-9_-]+\.(?:webp|png|jpe?g)|api\/media\/[a-f0-9-]{36})$/),
  specs: z.array(z.string().trim().min(1).max(180)).max(15),
  network: z.enum(["4G", "5G", "FIBRE", "OTHER"]).default("OTHER"),
  speedMbps: z.number().int().min(0).max(10000).default(0),
  stock: z.number().int().min(0).max(1000000).nullable().default(null),
  inStock: z.boolean().default(true),
  availabilityOverride: z.enum(availabilityOverrides).nullable().optional(),
  published: z.boolean().default(false),
}).superRefine((p, ctx) => {
  if (p.kind === "PLAN" && p.billingPeriod !== "month") ctx.addIssue({ code: "custom", path: ["billingPeriod"], message: "Plans use monthly billing." })
  if (p.kind === "DEVICE" && p.billingPeriod !== "once") ctx.addIssue({ code: "custom", path: ["billingPeriod"], message: "Devices use one-time pricing." })
})
export type CatalogueProduct = z.infer<typeof productInput> & { id: string }
export const catalogueSeed: CatalogueProduct[] = [
  ...PRODUCTS.filter(p => p.category === "fwa").map(p => ({
    ...p, kind: "DEVICE" as const, billingPeriod: "once" as const,
    description: "Device only. Internet plans are sold separately. MEMA provides local setup guidance.",
    network: p.name.en.includes("5G") ? "5G" as const : "4G" as const,
    speedMbps: 0, stock: null, inStock: true, published: true,
  })),
  ...PACKAGES.map(p => ({
    id: p.id, slug: p.slug, category: "fwa" as const, kind: "PLAN" as const, billingPeriod: "month" as const,
    name: p.name, description: `Monthly ${p.network} plan. ${p.bonus}. Coverage and activation require confirmation.`,
    priceTZS: p.priceTZS, image: "/media/vodacom-partner.webp", specs: [p.bonus, "Monthly package", "Subject to coverage confirmation"],
    network: p.network, speedMbps: p.speedMbps, stock: null, inStock: true, published: true,
  })),
  ...FIBRE_TIERS.map(p => ({
    id: `fibre-${p.id.toLowerCase()}`, slug: `vodafibre-${p.id.toLowerCase()}`, category: "fibre" as const,
    kind: "PLAN" as const, billingPeriod: "month" as const, name: p.name, priceTZS: p.priceTZS,
    description: "Monthly VodaFibre plan. Coverage and installation are confirmed for your address.",
    image: "/media/vodacom-partner.webp", specs: ["Home fibre connection", "Monthly package", "Subject to coverage confirmation"],
    network: "FIBRE" as const, speedMbps: p.downMbps, stock: null, inStock: true, published: true,
  })),
].map(p => productInput.parse(p) as CatalogueProduct)

export const invoiceLineInput = z.object({
  description: z.string().trim().min(1).max(1000), rate: z.number().int().min(0).max(1000000000),
  quantity: z.number().int().min(1).max(10000),
})
export class InvoiceTotalError extends Error {}
export function invoiceTotals(lines: z.infer<typeof invoiceLineInput>[], discount = 0) {
  const valid = z.array(invoiceLineInput).min(1).max(50).parse(lines)
  const subtotal = valid.reduce((sum, line) => sum + line.rate * line.quantity, 0)
  if (!Number.isSafeInteger(subtotal) || subtotal > 1000000000000 || !Number.isSafeInteger(discount) || discount < 0 || discount > subtotal) throw new InvoiceTotalError("Keep the invoice total below TSh 1 trillion and the discount between zero and the subtotal.")
  return { subtotal, discount, total: subtotal - discount }
}

type DocumentRequirement = { key: string; label: string; required: boolean; multiple?: boolean }
export const lipaRequirements: Record<"COMPANY" | "INSTITUTION" | "PERSONAL", DocumentRequirement[]> = {
  COMPANY: [
    { key: "tin", label: "TIN certificate", required: true },
    { key: "licence", label: "Business licence", required: true },
    { key: "registration", label: "BRELA extract / certificate of incorporation", required: true },
    { key: "nida", label: "Representative and shareholders with 5% or more: NIDA IDs", required: true, multiple: true },
    { key: "introduction", label: "Stamped introduction letter", required: true },
    { key: "memorandum", label: "Full memorandum (MOU)", required: true },
    { key: "webform", label: "LIPA COMPANY MERCHANT FORM", required: true },
  ],
  INSTITUTION: [
    { key: "tin", label: "TIN certificate", required: true },
    { key: "registration", label: "Certificate of registration", required: true },
    { key: "nida", label: "Representative / directors / church leaders: NIDA IDs", required: true, multiple: true },
    { key: "introduction", label: "Stamped letter introducing the Lipa operator", required: true },
    { key: "constitution", label: "Constitution (Katiba)", required: true },
  ],
  PERSONAL: [
    { key: "tin", label: "TIN certificate", required: true },
    { key: "nida", label: "NIDA ID", required: true },
    { key: "businessPhoto", label: "Front photograph of the business", required: true },
    { key: "licence", label: "Business licence (optional)", required: false },
  ],
}
export function requiredDocuments(type: keyof typeof lipaRequirements, institutionType?: string) {
  return lipaRequirements[type].map(doc =>
    type === "INSTITUTION" && institutionType === "CHURCH" && doc.key === "constitution"
      ? { ...doc, required: false } : doc)
}
const lipaInput = z.object({
  institutionType: z.enum(["NGO","CHURCH","INSTITUTE"]).optional(),
  businessType: z.enum(["COMPANY", "INSTITUTION", "PERSONAL"]),
  businessName: z.string().trim().min(2).max(200),
  representative: z.string().trim().min(2).max(150),
  businessActivity: z.string().trim().min(2).max(500),
  phone: z.string().max(30).refine(v => validateMpesaPhone(v).valid, "Enter a valid Tanzanian contact number."),
  otherContacts: z.string().trim().max(500).default(""),
  location: z.string().trim().min(2).max(500),
  tillPhone: z.string().trim().max(30).default(""),
  agentRegistration: z.boolean().default(false),
  noMpesa: z.boolean().default(false),
  bankName: z.string().trim().max(120).default(""),
  bankBranch: z.string().trim().max(120).default(""),
  accountName: z.string().trim().max(200).default(""),
  accountNumber: z.string().trim().max(80).default(""),
  consent: z.literal(true, { error: "Consent is required to process your application." }),
}).superRefine((v, ctx) => {
  if (!(v.businessType === "INSTITUTION" && v.agentRegistration) && !validateMpesaPhone(v.tillPhone).valid)
    ctx.addIssue({ code: "custom", path: ["tillPhone"], message: "Provide the registered Vodacom Lipa number." })
  if (v.businessType === "PERSONAL" && !v.noMpesa)
    ctx.addIssue({ code: "custom", path: ["noMpesa"], message: "Confirm that the Lipa number has no M-Pesa account opened." })
  if (v.businessType === "COMPANY") for (const key of ["bankName", "bankBranch", "accountName", "accountNumber"] as const)
    if (!v[key]) ctx.addIssue({ code: "custom", path: [key], message: "Company bank details are required." })
})
export const validateLipa = (value: unknown) => lipaInput.safeParse(value)
export const asCartProduct = (product: CatalogueProduct): IProduct => product
