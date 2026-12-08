import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import { COOKIE_NAME, verifyToken } from "@/lib/auth"
import { getStaff } from "@/lib/crm/session"
import CrmNav from "@/components/crm-nav"
import "@/styles/crm.css"
export const metadata = { title: "MEMA Workspace", robots: { index: false, follow: false } }
export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const pathname = (await headers()).get("x-mema-pathname")
  if (pathname === "/crm/login" || pathname === "/crm/activate") {
    return <div className="crm-workspace">{children}</div>
  }
  const staff = await getStaff()
  if (!staff) {
    if (pathname === "/crm/preview") return <div className="crm-workspace">{children}</div>
    if (process.env.MEMA_CRM_UI_FIXTURES !== "true") redirect("/crm/login")
    // The isolated browser runner intercepts API calls; its fake user has no database access.
    const token = (await cookies()).get(COOKIE_NAME)?.value
    const payload = token ? await verifyToken(token) : null
    if (payload?.email !== "synthetic-ui@example.test") redirect("/crm/login")
    return <div className="crm-workspace"><a href="#workspace-content" className="skip-link">Skip to workspace</a><CrmNav user={{ id: payload.userId, email: payload.email }} /><main className="crm-content" id="workspace-content">{children}</main></div>
  }
  const { id, email, name, role, photoUrl, modules } = staff
  return <div className="crm-workspace"><a href="#workspace-content" className="skip-link">Skip to workspace</a><CrmNav user={{ id, email, name, role, photoUrl, modules }} /><main className="crm-content" id="workspace-content">{children}</main></div>
}
