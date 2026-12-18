import { prisma } from "@/lib/db"

/** Latest visit by a *different* agent per outlet — duplicate-visit warning marker. */
export async function visitedByOtherMap(outletIds: number[], excludeUserId: number) {
  const map = new Map<number, { name: string; at: Date }>()
  if (!outletIds.length) return map
  const visits = await prisma.visit.findMany({
    where: { outletId: { in: outletIds }, userId: { not: excludeUserId } },
    orderBy: { checkInAt: "desc" },
    select: { outletId: true, checkInAt: true, user: { select: { name: true } } },
    take: 1000,
  }).catch(() => [])
  for (const v of visits) {
    if (v.outletId !== null && !map.has(v.outletId)) map.set(v.outletId, { name: v.user.name, at: v.checkInAt })
  }
  return map
}
