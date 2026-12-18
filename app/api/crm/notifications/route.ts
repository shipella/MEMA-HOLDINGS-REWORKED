import { prisma } from "@/lib/db"
import { commerceError, commerceStaff, noStore } from "@/lib/commerce/server"

export async function GET(request: Request) {
  try {
    const staff = await commerceStaff(request)
    const [orders, lipa, catalogue] = await Promise.all([
      staff.modules.includes("orders") ? prisma.order.findMany({
        where: { status: "PENDING", ...(staff.managesAll ? {} : { userId: staff.id }) },
        select: { id:true },
      }) : [],
      staff.modules.includes("lipa") ? prisma.lipaApplication.findMany({
        where: { status:"NEW", reviewedBy:null }, select: { id:true },
      }) : [],
      staff.modules.includes("catalogue") ? prisma.catalogueEntry.findMany({
        where:{stock:{lte:5,gt:0},inStock:true,availabilityOverride:null},select:{id:true,updatedAt:true},
      }) : [],
    ])
    return Response.json({
      orders:orders.map(o=>String(o.id)), lipa:lipa.map(a=>a.id),
      catalogue:catalogue.map(p=>`${p.id}:${p.updatedAt.getTime()}`),
    },{headers:noStore})
  } catch(error) { return commerceError(error) }
}
