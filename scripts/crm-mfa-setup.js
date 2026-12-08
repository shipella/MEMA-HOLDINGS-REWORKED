// Plain-JS version of crm-mfa-setup.ts (run with node, not tsx: the tsx/ESM
// loader breaks Prisma's query-engine library on some hosts).
// Usage: npm run crm:mfa:setup -- staff@example.com [--reset]
const { createCipheriv, createHash, randomBytes, randomUUID } = require("node:crypto")
const { PrismaClient } = require("@prisma/client")
const { Secret } = require("otpauth")

function encryptionKey() {
  const encoded = process.env.CRM_MFA_KEY ?? ""
  if (!/^[a-f0-9]{64}$/i.test(encoded)) throw new Error("CRM_MFA_KEY must be a 32-byte hex key")
  return Buffer.from(encoded, "hex")
}
function encryptMfaSecret(secret, userId) {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv)
  cipher.setAAD(Buffer.from(String(userId)))
  const encrypted = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64url")
}
const createMfaSecret = () => new Secret({ size: 20 }).base32
const newMfaCode = () => randomBytes(10).toString("hex")
const mfaCodeDigest = (code) => createHash("sha256").update(code.trim().toLowerCase()).digest("hex")

const prisma = new PrismaClient()

async function main() {
  const [email, option, extra] = process.argv.slice(2)
  if (!email || extra || (option && option !== "--reset")) throw new Error("Usage: npm run crm:mfa:setup -- staff@example.com [--reset]")
  const user = await prisma.user.findUnique({ where: { email }, include: { crmMfa: true } })
  if (!user) throw new Error("Staff account not found.")
  if (user.crmMfa?.enabled && option !== "--reset") throw new Error("Already enrolled. Use --reset only after verifying the staff member's identity.")
  const code = newMfaCode()
  const data = {
    secret: encryptMfaSecret(createMfaSecret(), user.id), generation: randomUUID(),
    setupDigest: mfaCodeDigest(code), autoEnroll: false,
    setupExpires: new Date(Date.now() + 60 * 60000),
    enabled: false, lastCounter: 0, revision: 0, recovery: [],
  }
  if (user.crmMfa) {
    const updated = await prisma.crmMfa.updateMany({
      where: { userId: user.id, generation: user.crmMfa.generation, revision: user.crmMfa.revision },
      data,
    })
    if (!updated.count) throw new Error("Enrollment changed. Review the account before retrying.")
  } else {
    await prisma.crmMfa.create({ data: { userId: user.id, ...data } })
  }
  process.stdout.write("Setup code for " + user.email + " (expires in 1 hour): " + code + "\n")
}

main().catch(error => {
  const message = error instanceof Error && !("code" in error) ? error.message : "Could not issue setup code."
  console.error(message)
  process.exitCode = 1
}).finally(() => prisma.$disconnect())
