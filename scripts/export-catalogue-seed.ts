import * as fs from "node:fs"
import * as path from "node:path"
import { catalogueSeed } from "../lib/commerce/contracts"

const out = path.join(__dirname, "..", "prisma", "catalogue-seed.json")
fs.writeFileSync(out, JSON.stringify(catalogueSeed, null, 2) + "\n")
console.log(`Wrote ${catalogueSeed.length} catalogue entries to prisma/catalogue-seed.json`)
