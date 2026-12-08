import type { CrmModule } from "./access"

export const reportOptions = {
  "m2m-sales": {
    title: "M2M Sales Report",
    description: "Internet orders, order items, commercial invoices, invoice items, payments and sales pipeline.",
  },
  lipa: {
    title: "Lipa Report",
    description: "Applications, review status, document counts, leads and opportunities.",
  },
  mkulima: {
    title: "Mkulima Report",
    description: "Leads and opportunities, including recorded crops, volumes and farm locations.",
  },
  targets: {
    title: "Sales Targets Report",
    description: "Monthly targets by sales agent and product category, with recorded progress.",
  },
} as const

export type ReportType = keyof typeof reportOptions

export const reportModules: Record<ReportType, CrmModule[]> = {
  "m2m-sales": ["orders", "sales-invoices", "sales", "leads", "opportunities"],
  lipa: ["lipa", "leads", "opportunities"],
  mkulima: ["leads", "opportunities"],
  targets: ["targets"],
}

export function isReportType(value: string | null): value is ReportType {
  return value !== null && Object.hasOwn(reportOptions, value)
}
