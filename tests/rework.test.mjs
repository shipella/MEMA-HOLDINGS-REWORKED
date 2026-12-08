import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync, existsSync } from "node:fs"

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8")

test("three main product routes exist", () => {
  for (const route of ["m2m", "lipa", "m-kulima"])
    assert.ok(existsSync(new URL(`../app/${route}/page.tsx`, import.meta.url)), `${route} route missing`)
})
test("Prisma targets MySQL and supports large private contracts", () => {
  assert.match(read("prisma/schema.prisma"), /provider\s*=\s*"mysql"/)
  assert.match(read("prisma/schema.prisma"), /signedContract\s+String\?\s+@db.LongText/)
})
test("bootstrap does not ship a hard-coded administrator password", () => {
  assert.doesNotMatch(read("prisma/seed.js"), /Mema@2025/)
  assert.match(read("prisma/seed.js"), /ADMIN_PASSWORD/)
})
test("production builds do not ignore TypeScript errors", () => {
  assert.doesNotMatch(read("next.config.mjs"), /ignoreBuildErrors:\s*true/)
})
test("cPanel startup and hosting instructions exist", () => {
  assert.ok(existsSync(new URL("../server.cjs", import.meta.url)))
  assert.ok(existsSync(new URL("../docs/CPANEL-HOSTING.md", import.meta.url)))
})
