import { prisma } from "@/lib/db"
import { getStaff } from "@/lib/crm/session"
import { canSeeAllAgents } from "@/lib/crm/access"

export const dynamic = "force-dynamic"

const noStore = { "Cache-Control": "private, no-store" }

/** Profile photo for map bubbles. Supervisors/managers may view any agent's; agents only their own. */
export async function GET(request: Request) {
  try {
    const staff = await getStaff()
    if (!staff) return Response.json({ error: "Unauthorized" }, { status: 401, headers: noStore })
    if (!staff.modules.includes("rtm")) return Response.json({ error: "RTM field force access required" }, { status: 403, headers: noStore })
    const userId = Number(new URL(request.url).searchParams.get("userId"))
    if (!Number.isSafeInteger(userId) || userId < 1) return Response.json({ error: "userId required" }, { status: 400, headers: noStore })
    if (!canSeeAllAgents(staff.role) && userId !== staff.id) return Response.json({ error: "Forbidden" }, { status: 403, headers: noStore })
    const photo = await prisma.profilePhoto.findUnique({ where: { userId } })
    if (!photo) return Response.json({ error: "Profile photo not found." }, { status: 404, headers: noStore })
    return new Response(new Uint8Array(photo.content), { headers: { ...noStore, "Content-Type": "image/webp" } })
  } catch {
    return Response.json({ error: "Database unavailable" }, { status: 503, headers: noStore })
  }
}
