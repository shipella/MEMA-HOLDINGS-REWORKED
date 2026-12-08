import Records from "@/components/crm/records"
import { getStaff } from "@/lib/crm/session"
import { isAdmin } from "@/lib/crm/access"

export default async function Page() {
  const staff = await getStaff()
  return <Records resource="knowledge" canCreate={!!staff && isAdmin(staff.role)} />
}
