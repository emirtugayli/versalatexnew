import "dotenv/config";
import { PrismaClient } from "../../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

async function main() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  const users = await prisma.user.findMany({ select: { id: true, email: true } });

  let updated = 0;
  for (const user of users) {
    const normalized = user.email.trim().toLowerCase();
    if (normalized !== user.email) {
      await prisma.user.update({
        where: { id: user.id },
        data: { email: normalized },
      });
      console.log(`  ${user.email} → ${normalized}`);
      updated++;
    }
  }

  console.log(`\n${updated}/${users.length} kullanıcı email normalize edildi.`);
  await prisma.$disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
