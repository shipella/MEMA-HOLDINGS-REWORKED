export const crmModules = {
  overview: "Overview", opportunities: "Opportunities", leads: "Leads & customers", mkulima: "M-Kulima enquiries",
  catalogue: "Catalogue", orders: "Orders", sales: "Sales", "sales-invoices": "Commercial invoices",
  lipa: "Lipa applications", credit: "Credit ledger", invoice: "Survey invoices",
  accounts: "V-Accounts", targets: "Targets", reports: "Reports", cases: "Support cases",
  knowledge: "Knowledge base", "ai-assistant": "AI assistant",
  rtm: "RTM field force", commissions: "Commissions & incentives",
} as const

export type CrmModule = keyof typeof crmModules
export const moduleKeys = Object.keys(crmModules) as CrmModule[]
export const staffRoles = ["Manager", "Director", "Supervisor", "Sales Agent"] as const
const managers = ["admin", "manager", "sales manager", "business manager"]

export const isAdmin = (role: string) => role.toLowerCase() === "admin"

/** Supervisors and managers see the whole field team on the RTM live map; agents only see themselves. */
export const canSeeAllAgents = (role: string) =>
  ["admin", "manager", "sales manager", "business manager", "director", "supervisor"].includes(role.toLowerCase())
export const canAssignTargets = (role: string) => managers.includes(role.toLowerCase())
export const isModule = (key: string): key is CrmModule => Object.hasOwn(crmModules, key)

export function defaultModules(role: string): CrmModule[] {
  const key = role.toLowerCase()
  if (["admin", "sales manager", "business manager"].includes(key)) return moduleKeys
  if (["manager", "director", "supervisor"].includes(key)) {
    return ["overview", "opportunities", "leads", "mkulima", "targets", "reports", "rtm", "commissions"]
  }
  return moduleKeys.filter(module => module !== "lipa")
}

export function visibleModules(role: string, saved: unknown): CrmModule[] {
  if (isAdmin(role)) return moduleKeys
  const modules = Array.isArray(saved) ? saved.filter((value): value is CrmModule => typeof value === "string" && isModule(value)) : defaultModules(role)
  return modules
}

export function moduleForPath(path: string): CrmModule | undefined {
  if (path === "/crm" || path === "/crm/") return "overview"
  const segment = path.split("/")[path.startsWith("/api/") ? 3 : 2]
  const key = { documents: "lipa", media: "catalogue" }[segment] ?? segment
  return key && isModule(key) ? key : undefined
}
