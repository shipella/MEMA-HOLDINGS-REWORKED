import "server-only"
import { prisma } from "@/lib/db"
import { canAssignTargets } from "./access"

export function targetRecords(staff: { id: number; role: string }) {
  return prisma.target.findMany({
    where: canAssignTargets(staff.role) ? {} : { userId: staff.id },
    include: { user: { select: { name: true, email: true } } },
    orderBy: [{ year: "desc" }, { month: "desc" }, { user: { name: "asc" } }, { category: "asc" }, { id: "asc" }],
  })
}
