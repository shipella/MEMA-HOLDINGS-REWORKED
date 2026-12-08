import { NextResponse } from "next/server"
import { getStaff } from "@/lib/crm/session"
import { logErrorInfo } from "@/lib/rate-limit"

export async function GET() {
  try {
    const staff = await getStaff()
    if (!staff) return NextResponse.json({ user: null })
    const { id, email, name, role } = staff
    return NextResponse.json({ user: { id, email, name, role } })
  } catch (e) {
    console.error("Auth me error:", logErrorInfo(e))
    return NextResponse.json({ user: null }, { status: 200 })
  }
}
