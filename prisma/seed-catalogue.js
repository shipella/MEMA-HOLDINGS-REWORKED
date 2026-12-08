// Plain-JS catalogue seed (run with node, not tsx: the tsx/ESM loader breaks
// Prisma's query-engine library on some hosts with a "timer has gone away" panic).
// Data lives in catalogue-seed.json, generated from lib/commerce/contracts.ts by
// scripts/export-catalogue-seed.ts. Idempotent: never overwrites existing edits.
const fs = require("node:fs")
const path = require("node:path")
const { PrismaClient } = require("@prisma/client")

const seedPath = path.join(__dirname, "catalogue-seed.json")
const catalogueSeed = JSON.parse(fs.readFileSync(seedPath, "utf8"))
const db = new PrismaClient()

async function main() {
  for (const p of catalogueSeed) {
    await db.catalogueEntry.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id, slug: p.slug, nameEn: p.name.en, nameSw: p.name.sw, description: p.description,
        category: p.category, kind: p.kind, billingPeriod: p.billingPeriod, price: p.priceTZS,
        imageUrl: p.image, specs: p.specs, network: p.network, speedMbps: p.speedMbps,
        inStock: p.inStock, stock: p.stock, published: p.published,
      },
    })
  }
  console.log("Initial device and monthly-plan catalogue seeded; existing edits preserved. X25 showcase excluded.")
}

main()
  .catch(() => {
    console.error("Catalogue seed failed. Check MySQL connectivity and apply migrations first.")
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())
