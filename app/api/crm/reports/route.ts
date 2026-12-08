import { commerceError, commerceStaff, CommerceError } from "@/lib/commerce/server"
import { isReportType, reportModules } from "@/lib/crm/report-options"
import { reportDownload } from "@/lib/crm/report-workbook"

export async function GET(request: Request) {
  try {
    const staff = await commerceStaff(request)
    const kind = new URL(request.url).searchParams.get("type")
    if (!isReportType(kind)) throw new CommerceError("Choose a report type.")
    if (!reportModules[kind].every(module => staff.modules.includes(module))) {
      throw new CommerceError("You do not have access to all sections included in this report.", 403)
    }
    return await reportDownload(kind, staff)
  } catch (error) {
    return commerceError(error)
  }
}
