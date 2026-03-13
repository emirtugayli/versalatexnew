import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  const [totalUsers, activeUsers, companyCounts, recentLogins, projectCount, editorSessionCount, sekilSessionCount, tokenTotals] =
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
      prisma.project.count(),
      prisma.editorSession.count(),
      prisma.sekilSession.count(),
      prisma.tokenUsage.aggregate({
        _sum: { totalTokens: true, inputTokens: true, outputTokens: true },
        _count: true,
      }),
    ]);

  return NextResponse.json({
    totalUsers,
    activeUsers,
    companyCounts,
    recentLogins,
    projectCount,
    editorSessionCount,
    sekilSessionCount,
    tokenTotals: {
      totalTokens: tokenTotals._sum.totalTokens ?? 0,
      totalInputTokens: tokenTotals._sum.inputTokens ?? 0,
      totalOutputTokens: tokenTotals._sum.outputTokens ?? 0,
      callCount: tokenTotals._count,
    },
  });
}
