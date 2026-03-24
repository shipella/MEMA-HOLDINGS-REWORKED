import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import { verifyToken, COOKIE_NAME } from "@/lib/auth"
import CrmNav from "@/components/crm-nav"

export default async function CrmLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  const payload = token ? await verifyToken(token) : null

  if (!payload) {
    return <>{children}</>
  }

  return (
    <>
      <CrmNav user={{ id: payload.userId, email: payload.email }} />
      <div className="min-h-screen pt-16 lg:pl-64">
        {children}
      </div>
    </>
  )
}
