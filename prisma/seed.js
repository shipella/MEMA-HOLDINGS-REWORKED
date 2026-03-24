const { PrismaClient } = require("@prisma/client")
const bcrypt = require("bcryptjs")

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding database...")

  const roles = [
    "Admin",
    "Sales Manager",
    "Business Manager",
    "FWA Supervisor",
    "M2M Supervisor",
    "Lipa Supervisor",
    "Business Analyst",
    "Credit Control",
    "Uploading Team",
    "Sales Agent"
  ]

  for (const roleName of roles) {
    await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName },
    })
  }
  console.log("Roles created")

  const adminRole = await prisma.role.findFirst({ where: { name: "Admin" } })
  
  if (!adminRole) {
    console.error("Admin role not found!")
    process.exit(1)
  }

  const hashedPassword = await bcrypt.hash("Mema@2025", 10)
  
  const existingAdmin = await prisma.user.findFirst({
    where: { email: "admin@mema.co.tz" },
  })

  if (existingAdmin) {
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: { 
        password: hashedPassword,
        name: "CRM Admin",
        roleId: adminRole.id,
      },
    })
    console.log("Admin user updated: admin@mema.co.tz / Mema@2025")
  } else {
    await prisma.user.create({
      data: {
        email: "admin@mema.co.tz",
        password: hashedPassword,
        name: "CRM Admin",
        roleId: adminRole.id,
      },
    })
    console.log("Admin user created: admin@mema.co.tz / Mema@2025")
  }

  console.log("Database seeded successfully!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
