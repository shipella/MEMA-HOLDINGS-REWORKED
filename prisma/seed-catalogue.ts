import { PrismaClient } from "@prisma/client"
import { catalogueSeed } from "../lib/commerce/contracts"
const db = new PrismaClient()
async function main() {
  for (const p of catalogueSeed) {
    // Idempotent: never overwrite stock/prices/content edited by administrators.
    await db.catalogueEntry.upsert({ where: { id: p.id }, update: {}, create: {
      id: p.id, slug: p.slug, nameEn: p.name.en, nameSw: p.name.sw, description: p.description,
      category: p.category, kind: p.kind, billingPeriod: p.billingPeriod, price: p.priceTZS,
      imageUrl: p.image, specs: p.specs, network: p.network, speedMbps: p.speedMbps,
      inStock: p.inStock, stock: p.stock, published: p.published,
    } })
  }
  console.log("Initial device and monthly-plan catalogue seeded; existing edits preserved. X25 showcase excluded.")
}
main().catch(() => { console.error("Catalogue seed failed. Check MySQL connectivity and apply migrations first."); process.exitCode = 1 }).finally(() => db.$disconnect())
