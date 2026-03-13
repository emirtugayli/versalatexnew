import Link from "next/link";
import { prisma } from "@/lib/db";
import { calculateCost } from "@/lib/token-tracker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

function formatTokens(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(2) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
}

export default async function TokenUsagePage() {
  // Tüm token kayıtları
  const records = await prisma.tokenUsage.findMany({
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
      callCount: number;
      byModule: Record<string, { tokens: number; cost: number }>;
    }
  >();

  let grandTotalTokens = 0;
  let grandTotalCost = 0;

  for (const r of records) {
    const cost = calculateCost(r.model, r.inputTokens, r.outputTokens);
    grandTotalTokens += r.totalTokens;
    grandTotalCost += cost;

    if (!userAgg.has(r.userId)) {
      userAgg.set(r.userId, {
        totalInput: 0,
        totalOutput: 0,
        totalTokens: 0,
        totalCost: 0,
        callCount: 0,
        byModule: {},
      });
    }
    const agg = userAgg.get(r.userId)!;
    agg.totalInput += r.inputTokens;
    agg.totalOutput += r.outputTokens;
    agg.totalTokens += r.totalTokens;
    agg.totalCost += cost;
    agg.callCount += 1;

    if (!agg.byModule[r.module]) {
      agg.byModule[r.module] = { tokens: 0, cost: 0 };
    }
    agg.byModule[r.module].tokens += r.totalTokens;
    agg.byModule[r.module].cost += cost;
  }

  const sortedUsers = Array.from(userAgg.entries())
    .map(([userId, agg]) => ({ userId, ...agg, user: userMap.get(userId) }))
    .sort((a, b) => b.totalTokens - a.totalTokens);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Token Kullanımı</h1>

      {/* Genel özet */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-2xl font-bold">{formatTokens(grandTotalTokens)}</p>
            <p className="text-sm text-muted-foreground">Toplam Token</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-2xl font-bold">${grandTotalCost.toFixed(4)}</p>
            <p className="text-sm text-muted-foreground">Tahmini Maliyet</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-2xl font-bold">{records.length}</p>
            <p className="text-sm text-muted-foreground">Toplam AI İstek</p>
          </CardContent>
        </Card>
      </div>

      {/* Kullanıcı tablosu */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Kullanıcı Bazlı Kullanım</CardTitle>
        </CardHeader>
        <CardContent>
          {sortedUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground">Henüz token kullanımı yok.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 font-medium">Kullanıcı</th>
                    <th className="pb-2 font-medium">Şirket</th>
                    <th className="pb-2 font-medium text-right">İstek</th>
                    <th className="pb-2 font-medium text-right">Input</th>
                    <th className="pb-2 font-medium text-right">Output</th>
                    <th className="pb-2 font-medium text-right">Toplam</th>
                    <th className="pb-2 font-medium text-right">Maliyet</th>
                    <th className="pb-2 font-medium text-right">Modüller</th>
                    <th className="pb-2 font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {sortedUsers.map(({ userId, user, totalInput, totalOutput, totalTokens, totalCost, callCount, byModule }) => (
                    <tr key={userId} className="border-b last:border-0">
                      <td className="py-3">
                        <div>
                          <span className="font-medium">{user?.name ?? "Bilinmiyor"}</span>
                          <br />
                          <span className="text-xs text-muted-foreground">{user?.email}</span>
                        </div>
                      </td>
                      <td className="py-3 text-muted-foreground">{user?.company ?? "-"}</td>
                      <td className="py-3 text-right">{callCount}</td>
                      <td className="py-3 text-right">{formatTokens(totalInput)}</td>
                      <td className="py-3 text-right">{formatTokens(totalOutput)}</td>
                      <td className="py-3 text-right font-medium">{formatTokens(totalTokens)}</td>
                      <td className="py-3 text-right">${totalCost.toFixed(4)}</td>
                      <td className="py-3 text-right">
                        <div className="flex flex-wrap gap-1 justify-end">
                          {Object.entries(byModule).map(([mod, data]) => (
                            <Badge key={mod} variant="secondary" className="text-xs">
                              {mod}: {formatTokens(data.tokens)}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        <Link href={`/admin/token-usage/${userId}`}>
                          <Button variant="ghost" size="sm">
                            Detay &rarr;
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
