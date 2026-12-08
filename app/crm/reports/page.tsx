import Reports from "@/components/crm/reports"
import { getStaff } from "@/lib/crm/session"
import { reportModules, type ReportType } from "@/lib/crm/report-options"

export default async function Page() {
  const staff = await getStaff()
  const available = (Object.keys(reportModules) as ReportType[]).filter(type =>
    reportModules[type].every(module => staff?.modules.includes(module)))
  return <Reports available={available} />
}
