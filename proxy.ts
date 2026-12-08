import { NextResponse, type NextRequest } from "next/server"
import { verifyToken, COOKIE_NAME } from "@/lib/auth"
import { staffFromToken } from "@/lib/crm/session"
import { isAdmin, moduleForPath } from "@/lib/crm/access"

function withPathname(request: NextRequest) {
  const headers = new Headers(request.headers)
  headers.set("x-mema-pathname", request.nextUrl.pathname)
  return NextResponse.next({ request: { headers } })
}

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname
  if (path.endsWith(".php")) return new NextResponse("Not found", { status: 404 })
  if (!path.startsWith("/crm")) return NextResponse.next()
  // The layout needs the pathname (notably to render /crm/login bare, without
  // the workspace shell, even when a staff session already exists).
  if (path === "/crm/login" || path === "/crm/preview" || path === "/crm/activate") return withPathname(request)
  const token = request.cookies.get(COOKIE_NAME)?.value
  const session = token && await verifyToken(token)
  if (!session) return NextResponse.redirect(new URL("/crm/login", request.url))
  if (process.env.MEMA_CRM_UI_FIXTURES === "true" && session.email === "synthetic-ui@example.test") return withPathname(request)
  const staff = await staffFromToken(token)
  if (!staff) return NextResponse.redirect(new URL("/crm/login", request.url))
  const module = moduleForPath(path)
  if ((module && !staff.modules.includes(module)) || (path === "/crm/staff" && !isAdmin(staff.role))) {
    return NextResponse.redirect(new URL("/crm/settings?access=denied", request.url))
  }
  return withPathname(request)
}
export const config = { matcher: ["/crm/:path*", "/:path(.*\\.php)"] }
