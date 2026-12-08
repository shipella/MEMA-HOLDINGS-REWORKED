import Dashboard from "@/components/crm/dashboard"
import { getStaff } from "@/lib/crm/session"

export default async function Page() {
  const staff = await getStaff()
  return <Dashboard userName={staff?.name} modules={staff?.modules} />
}
