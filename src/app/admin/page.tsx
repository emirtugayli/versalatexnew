import Link from "next/link";
import { prisma } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, UserCheck, Building2, FileText, PenTool, Image, Coins } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [totalUsers, activeUsers, recentLogins, projectCount, editorSessionCount, sekilSessionCount, tokenTotals] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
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
      _sum: { totalTokens: true },
      _count: true,
    }),
  ]);

  const companyCounts = await prisma.user.groupBy({
    by: ["company"],
    _count: { id: true },
    where: { isActive: true },
  });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">{totalUsers}</p>
                <p className="text-sm text-muted-foreground">
                  Toplam Kullanıcı
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <UserCheck className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{activeUsers}</p>
                <p className="text-sm text-muted-foreground">
                  Aktif Kullanıcı
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Building2 className="h-8 w-8 text-muted-foreground" />
              <div>
                <p className="text-2xl font-bold">
                  {companyCounts.filter((c) => c.company).length}
                </p>
                <p className="text-sm text-muted-foreground">Şirket</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Module Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <FileText className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-2xl font-bold">{projectCount}</p>
                <p className="text-sm text-muted-foreground">Yazı Projesi</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <PenTool className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-2xl font-bold">{editorSessionCount}</p>
                <p className="text-sm text-muted-foreground">Editör Oturumu</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Image className="h-8 w-8 text-orange-600" />
              <div>
                <p className="text-2xl font-bold">{sekilSessionCount}</p>
                <p className="text-sm text-muted-foreground">Şekil Oturumu</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Token Usage */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Coins className="h-8 w-8 text-amber-600" />
              <div>
                <p className="text-2xl font-bold">
                  {((tokenTotals._sum.totalTokens ?? 0) / 1000).toFixed(1)}K
                </p>
                <p className="text-sm text-muted-foreground">
                  Toplam Token ({tokenTotals._count} istek)
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Coins className="h-8 w-8 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">
                    Detaylı token kullanım raporu
                  </p>
                </div>
              </div>
              <Link href="/admin/token-usage">
                <Button variant="outline" size="sm">
                  Token Kullanımı &rarr;
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Company Distribution */}
      {companyCounts.filter((c) => c.company).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Şirket Dağılımı</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {companyCounts
                .filter((c) => c.company)
                .map((c) => (
                  <Badge key={c.company} variant="secondary">
                    {c.company} ({c._count.id})
                  </Badge>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Logins */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Son Girişler</CardTitle>
          <Link href="/admin/kullanicilar">
            <Button variant="outline" size="sm">
              Tüm Kullanıcılar &rarr;
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {recentLogins.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Henüz giriş kaydı yok.
            </p>
          ) : (
            <div className="space-y-2">
              {recentLogins.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between py-2 border-b last:border-0"
                >
                  <div>
                    <span className="text-sm font-medium">{user.name}</span>
                    <span className="text-xs text-muted-foreground ml-2">
                      {user.email}
                    </span>
                    {user.company && (
                      <Badge variant="outline" className="ml-2 text-xs">
                        {user.company}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        user.role === "ADMIN" ? "default" : "secondary"
                      }
                      className="text-xs"
                    >
                      {user.role}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {user.lastLoginAt
                        ? new Date(user.lastLoginAt).toLocaleString("tr-TR")
                        : "-"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
