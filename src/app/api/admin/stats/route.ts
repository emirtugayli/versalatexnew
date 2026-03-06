import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  const [totalUsers, activeUsers, companyCounts, recentLogins] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true } }),
      prisma.user.groupBy({
        by: ["company"],
        _count: { id: true },
        where: { isActive: true },
      }),
      prisma.user.findMany({
        where: { lastLoginAt: { not: null } },
        orderBy: { lastLoginAt: "desc" },
        take: 10,
        select: {
          id: true,
          name: true,
          email: true,
          company: true,
          role: true,
          lastLoginAt: true,
        },
      }),
    ]);

  return NextResponse.json({
    totalUsers,
    activeUsers,
    companyCounts,
    recentLogins,
  });
}
