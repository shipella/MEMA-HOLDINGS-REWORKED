import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import { verifyToken, COOKIE_NAME } from "@/lib/auth"
import OpportunitiesClient from "./opportunities-client"

export default async function OpportunitiesPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  const payload = token ? await verifyToken(token) : null
  if (!payload) {
    redirect("/crm/login")
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-foreground">Opportunities</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Manage and create opportunities
      </p>
      <OpportunitiesClient />
    </div>
  )
}
