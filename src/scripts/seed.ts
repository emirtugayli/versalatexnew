import "dotenv/config";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

async function main() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  const hashedPassword = await bcrypt.hash("VersaLatex2026!", 12);

  const admin = await prisma.user.upsert({
    where: { email: "admin@versalatex.com" },
    update: {},
    create: {
      email: "admin@versalatex.com",
      name: "VersaLatex Admin",
      password: hashedPassword,
      role: "ADMIN",
      company: "VersaLatex",
      isActive: true,
    },
  });

  console.log("Admin oluşturuldu:", admin.email);
  await prisma.$disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
