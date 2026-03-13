import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateCost } from "@/lib/token-tracker";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const dateFilter: { createdAt?: { gte?: Date; lte?: Date } } = {};
  if (from || to) {
    dateFilter.createdAt = {};
    if (from) dateFilter.createdAt.gte = new Date(from);
    if (to) dateFilter.createdAt.lte = new Date(to + "T23:59:59.999Z");
  }

  // Kullanıcı bazlı gruplu özet
  const records = await prisma.tokenUsage.findMany({
    where: dateFilter,
    select: {
      userId: true,
      module: true,
      model: true,
      inputTokens: true,
      outputTokens: true,
      totalTokens: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  // Kullanıcı bilgileri
  const userIds = [...new Set(records.map((r) => r.userId))];
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true, email: true, company: true },
  });
  const userMap = new Map(users.map((u) => [u.id, u]));

  // Kullanıcı bazlı aggregation
  const userAgg = new Map<
    string,
    {
      totalInput: number;
      totalOutput: number;
      totalTokens: number;
      totalCost: number;
      byModule: Record<string, { input: number; output: number; cost: number }>;
      lastUsedAt: Date | null;
    }
  >();

  for (const r of records) {
    if (!userAgg.has(r.userId)) {
      userAgg.set(r.userId, {
        totalInput: 0,
        totalOutput: 0,
        totalTokens: 0,
        totalCost: 0,
        byModule: {},
        lastUsedAt: null,
      });
    }
    const agg = userAgg.get(r.userId)!;
    const cost = calculateCost(r.model, r.inputTokens, r.outputTokens);

    agg.totalInput += r.inputTokens;
    agg.totalOutput += r.outputTokens;
    agg.totalTokens += r.totalTokens;
    agg.totalCost += cost;

    if (!agg.lastUsedAt || r.createdAt > agg.lastUsedAt) {
      agg.lastUsedAt = r.createdAt;
    }

    if (!agg.byModule[r.module]) {
      agg.byModule[r.module] = { input: 0, output: 0, cost: 0 };
    }
    agg.byModule[r.module].input += r.inputTokens;
    agg.byModule[r.module].output += r.outputTokens;
    agg.byModule[r.module].cost += cost;
  }

  const usersResult = Array.from(userAgg.entries()).map(([userId, agg]) => {
    const user = userMap.get(userId);
    return {
      userId,
      userName: user?.name ?? "Bilinmiyor",
      email: user?.email ?? "",
      company: user?.company ?? null,
      totalInputTokens: agg.totalInput,
      totalOutputTokens: agg.totalOutput,
      totalTokens: agg.totalTokens,
      totalCost: Math.round(agg.totalCost * 10000) / 10000,
      byModule: agg.byModule,
      lastUsedAt: agg.lastUsedAt?.toISOString() ?? null,
    };
  });

  // Sırala: en çok token kullanan üstte
  usersResult.sort((a, b) => b.totalTokens - a.totalTokens);

  // Genel toplamlar
  const totalTokens = records.reduce((s, r) => s + r.totalTokens, 0);
  const totalCost = records.reduce(
    (s, r) => s + calculateCost(r.model, r.inputTokens, r.outputTokens),
    0
  );

  // Model bazlı toplam
  const byModel: Record<string, { count: number; tokens: number; cost: number }> = {};
  for (const r of records) {
    if (!byModel[r.model]) {
      byModel[r.model] = { count: 0, tokens: 0, cost: 0 };
    }
    byModel[r.model].count += 1;
    byModel[r.model].tokens += r.totalTokens;
    byModel[r.model].cost += calculateCost(r.model, r.inputTokens, r.outputTokens);
  }

  return NextResponse.json({
    users: usersResult,
    totals: {
      totalTokens,
      totalCost: Math.round(totalCost * 10000) / 10000,
      byModel,
    },
  });
}
