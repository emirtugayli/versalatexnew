import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { calculateCost } from "@/lib/token-tracker";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Yetkisiz" }, { status: 403 });
  }

  const { userId } = await params;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const dateFilter: { createdAt?: { gte?: Date; lte?: Date } } = {};
  if (from || to) {
    dateFilter.createdAt = {};
    if (from) dateFilter.createdAt.gte = new Date(from);
    if (to) dateFilter.createdAt.lte = new Date(to + "T23:59:59.999Z");
  }

  const [user, records] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true, company: true },
    }),
    prisma.tokenUsage.findMany({
      where: { userId, ...dateFilter },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
  ]);

  if (!user) {
    return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });
  }

  // İşlem bazlı özet
  const byOperation: Record<string, { count: number; tokens: number; cost: number }> = {};
  const byModel: Record<string, { count: number; tokens: number; cost: number }> = {};

  const recordsWithCost = records.map((r) => {
    const cost = calculateCost(r.model, r.inputTokens, r.outputTokens);

    // Operation aggregation
    if (!byOperation[r.operation]) {
      byOperation[r.operation] = { count: 0, tokens: 0, cost: 0 };
    }
    byOperation[r.operation].count += 1;
    byOperation[r.operation].tokens += r.totalTokens;
    byOperation[r.operation].cost += cost;

    // Model aggregation
    if (!byModel[r.model]) {
      byModel[r.model] = { count: 0, tokens: 0, cost: 0 };
    }
    byModel[r.model].count += 1;
    byModel[r.model].tokens += r.totalTokens;
    byModel[r.model].cost += cost;

    return {
      id: r.id,
      module: r.module,
      operation: r.operation,
      model: r.model,
      inputTokens: r.inputTokens,
      outputTokens: r.outputTokens,
      totalTokens: r.totalTokens,
      cost: Math.round(cost * 10000) / 10000,
      createdAt: r.createdAt.toISOString(),
    };
  });

  return NextResponse.json({
    user,
    records: recordsWithCost,
    summary: { byOperation, byModel },
  });
}
