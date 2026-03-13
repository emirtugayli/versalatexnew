import Link from "next/link";
import { notFound } from "next/navigation";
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

const MODULE_LABELS: Record<string, string> = {
  YAZI: "Yazı",
  EDITOR: "Editör",
  SEKIL: "Şekil",
};

export default async function TokenUsageDetailPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  const [user, records] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true, company: true },
    }),
    prisma.tokenUsage.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
  ]);

  if (!user) notFound();

  // Aggregations
  const byOperation: Record<string, { count: number; tokens: number; cost: number }> = {};
  const byModel: Record<string, { count: number; tokens: number; cost: number }> = {};
  let totalCost = 0;
  let totalTokens = 0;

  for (const r of records) {
    const cost = calculateCost(r.model, r.inputTokens, r.outputTokens);
    totalCost += cost;
    totalTokens += r.totalTokens;

    if (!byOperation[r.operation]) {
      byOperation[r.operation] = { count: 0, tokens: 0, cost: 0 };
    }
    byOperation[r.operation].count += 1;
    byOperation[r.operation].tokens += r.totalTokens;
    byOperation[r.operation].cost += cost;

    if (!byModel[r.model]) {
      byModel[r.model] = { count: 0, tokens: 0, cost: 0 };
    }
    byModel[r.model].count += 1;
    byModel[r.model].tokens += r.totalTokens;
    byModel[r.model].cost += cost;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{user.name}</h1>
          <p className="text-sm text-muted-foreground">
            {user.email} {user.company && `(${user.company})`}
          </p>
        </div>
        <Link href="/admin/token-usage">
          <Button variant="outline" size="sm">
            &larr; Geri
          </Button>
        </Link>
      </div>

      {/* Özet kartları */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-2xl font-bold">{formatTokens(totalTokens)}</p>
            <p className="text-sm text-muted-foreground">Toplam Token</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-2xl font-bold">${totalCost.toFixed(4)}</p>
            <p className="text-sm text-muted-foreground">Toplam Maliyet</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-2xl font-bold">{records.length}</p>
            <p className="text-sm text-muted-foreground">Toplam İstek</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-2xl font-bold">{Object.keys(byModel).length}</p>
            <p className="text-sm text-muted-foreground">Kullanılan Model</p>
          </CardContent>
        </Card>
      </div>

      {/* İşlem ve Model özeti yan yana */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">İşlem Bazlı</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(byOperation)
                .sort(([, a], [, b]) => b.tokens - a.tokens)
                .map(([op, data]) => (
                  <div key={op} className="flex items-center justify-between py-1 border-b last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{op}</span>
                      <Badge variant="secondary" className="text-xs">{data.count}x</Badge>
                    </div>
                    <div className="text-sm text-right">
                      <span className="font-medium">{formatTokens(data.tokens)}</span>
                      <span className="text-muted-foreground ml-2">${data.cost.toFixed(4)}</span>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Model Bazlı</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(byModel)
                .sort(([, a], [, b]) => b.tokens - a.tokens)
                .map(([model, data]) => (
                  <div key={model} className="flex items-center justify-between py-1 border-b last:border-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{model}</span>
                      <Badge variant="secondary" className="text-xs">{data.count}x</Badge>
                    </div>
                    <div className="text-sm text-right">
                      <span className="font-medium">{formatTokens(data.tokens)}</span>
                      <span className="text-muted-foreground ml-2">${data.cost.toFixed(4)}</span>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detaylı tablo */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Son İşlemler (max 500)</CardTitle>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <p className="text-sm text-muted-foreground">Henüz kayıt yok.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-2 font-medium">Tarih</th>
                    <th className="pb-2 font-medium">Modül</th>
                    <th className="pb-2 font-medium">İşlem</th>
                    <th className="pb-2 font-medium">Model</th>
                    <th className="pb-2 font-medium text-right">Input</th>
                    <th className="pb-2 font-medium text-right">Output</th>
                    <th className="pb-2 font-medium text-right">Toplam</th>
                    <th className="pb-2 font-medium text-right">Maliyet</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((r) => {
                    const cost = calculateCost(r.model, r.inputTokens, r.outputTokens);
                    return (
                      <tr key={r.id} className="border-b last:border-0">
                        <td className="py-2 text-muted-foreground">
                          {r.createdAt.toLocaleString("tr-TR")}
                        </td>
                        <td className="py-2">
                          <Badge variant="outline" className="text-xs">
                            {MODULE_LABELS[r.module] ?? r.module}
                          </Badge>
                        </td>
                        <td className="py-2">{r.operation}</td>
                        <td className="py-2 text-xs text-muted-foreground">{r.model}</td>
                        <td className="py-2 text-right">{formatTokens(r.inputTokens)}</td>
                        <td className="py-2 text-right">{formatTokens(r.outputTokens)}</td>
                        <td className="py-2 text-right font-medium">{formatTokens(r.totalTokens)}</td>
                        <td className="py-2 text-right">${cost.toFixed(4)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
