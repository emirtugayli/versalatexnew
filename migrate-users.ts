import "dotenv/config";
import Database from "better-sqlite3";
import { PrismaClient } from "./src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

type SQLiteUser = {
    id: string;
    email: string;
    name: string;
    password: string;
    role: string | null;
    company: string | null;
    isActive: number | boolean | null;
    lastLoginAt: string | null;
    createdAt: string | null;
    updatedAt: string | null;
};

async function main() {
    const sqlite = new Database("./dev.db", { readonly: true });

    const users = sqlite
        .prepare(`
      SELECT
        id,
        email,
        name,
        password,
        role,
        company,
        isActive,
        lastLoginAt,
        createdAt,
        updatedAt
      FROM User
    `)
        .all() as SQLiteUser[];

    console.log(`Toplam ${users.length} kullanıcı bulundu.`);

    for (const user of users) {
        await prisma.user.upsert({
            where: { email: user.email },
            update: {
                name: user.name,
                password: user.password,
                role: user.role ?? "USER",
                company: user.company ?? null,
                isActive: Boolean(user.isActive),
                lastLoginAt: user.lastLoginAt ? new Date(user.lastLoginAt) : null,
            },
            create: {
                id: user.id,
                email: user.email,
                name: user.name,
                password: user.password,
                role: user.role ?? "USER",
                company: user.company ?? null,
                isActive: Boolean(user.isActive),
                lastLoginAt: user.lastLoginAt ? new Date(user.lastLoginAt) : null,
                createdAt: user.createdAt ? new Date(user.createdAt) : new Date(),
                updatedAt: user.updatedAt ? new Date(user.updatedAt) : new Date(),
            },
        });

        console.log(`Taşındı: ${user.email}`);
    }

    sqlite.close();
    console.log("Kullanıcı taşıma işlemi tamamlandı.");
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });