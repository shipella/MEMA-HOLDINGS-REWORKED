import CrmNav from "@/components/crm-nav"
import Dashboard from "@/components/crm/dashboard"
import { getStaff } from "@/lib/crm/session"

export default async function Page() {
  const staff = await getStaff()
  if (staff) return <Dashboard preview userName={staff.name} modules={staff.modules} />
  return <><CrmNav preview user={{ id: 0, email: "preview", name: "MEMA Team", role: "Design preview" }} /><main className="crm-content" id="workspace-content"><Dashboard preview /></main></>
}
