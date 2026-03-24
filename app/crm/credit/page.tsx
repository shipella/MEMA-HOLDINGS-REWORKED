import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import { verifyToken, COOKIE_NAME } from "../../../lib/auth"
import LeadsClient from "../leads/leads-client"

export default async function CreditPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  const payload = token ? await verifyToken(token) : null
  if (!payload) {
    redirect("/crm/login")
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-foreground">Credit</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Track onboarding payments made by sales agents per client
      </p>
      <LeadsClient />
    </div>
  )
}
