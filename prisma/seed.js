const { PrismaClient } = require("@prisma/client")
const bcrypt = require("bcryptjs")
const prisma = new PrismaClient()
async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 16) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 16 characters). No default credentials are provided.")
  }
  if (Buffer.byteLength(password, "utf8") > 72) throw new Error("ADMIN_PASSWORD must be at most 72 UTF-8 bytes.")
  const role = await prisma.role.upsert({ where: { name: "Admin" }, create: { name: "Admin" }, update: {} })
  await prisma.role.upsert({ where: { name: "Sales Agent" }, create: { name: "Sales Agent" }, update: {} })
  // Re-running bootstrap never silently resets an existing user's password.
  await prisma.user.upsert({
    where: { email }, update: {},
    create: { email, password: await bcrypt.hash(password, 12), name: "MEMA Administrator", roleId: role.id },
  })
  console.log("Administrator bootstrap complete. Existing credentials, if any, were preserved.")
}
main().catch(() => { console.error("Bootstrap failed. Check administrator environment variables and MySQL connectivity."); process.exitCode = 1 })
  .finally(() => prisma.$disconnect())
