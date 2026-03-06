import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AppHeader from "@/components/layout/AppHeader";

export const dynamic = "force-dynamic";

const ICERIK_TURU_LABELS: Record<string, string> = {
  SORU_BANKASI: "Soru Bankası",
  DENEME: "Deneme",
  KONU_ANLATIM: "Konu Anlatım",
};

const KADEME_LABELS: Record<string, string> = {
  ILKOKUL: "İlkokul",
  ORTAOKUL: "Ortaokul",
  LISE: "Lise",
};

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const project = await prisma.project.findUnique({
    where: { id },
    include: {
      jobs: {
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { pages: true } },
        },
      },
    },
  });

  if (!project) notFound();

  return (
    <main className="min-h-screen bg-background">
      <AppHeader
        actions={
          <Link href={`/panel/yazi/project/${id}/new-job`}>
            <Button>+ Yeni İş</Button>
          </Link>
        }
      >
        <div>
          <h1 className="text-xl font-bold">{project.name}</h1>
          <p className="text-xs text-muted-foreground">
            {new Date(project.createdAt).toLocaleDateString("tr-TR")}
          </p>
        </div>
      </AppHeader>

      <div className="container mx-auto px-6 py-8">
        <h2 className="text-lg font-semibold mb-4">İşler</h2>

        {project.jobs.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <p className="text-lg mb-2">Henüz iş yok.</p>
            <p className="text-sm mb-4">İlk işi oluşturmak için SETUP formunu doldurun.</p>
            <Link href={`/panel/yazi/project/${id}/new-job`}>
              <Button>İlk İşi Oluştur</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {project.jobs.map((job) => (
              <Card key={job.id} className="h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-sm font-medium">
                      {job.mebKaynak}
                    </CardTitle>
                    <Badge
                      variant={job.status === "ACTIVE" ? "default" : "secondary"}
                      className="shrink-0"
                    >
                      {job.status === "ACTIVE" ? "Aktif" : job.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline" className="text-xs">
                      {KADEME_LABELS[job.egitimKademesi] ?? job.egitimKademesi}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {ICERIK_TURU_LABELS[job.icerikTuru] ?? job.icerikTuru}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {job.sinifDuzeyi}. Sınıf
                    </Badge>
                    {job.secenekSayisi && (
                      <Badge variant="outline" className="text-xs">
                        {job.secenekSayisi} şık
                      </Badge>
                    )}
                  </div>

                  <div className="text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{job._count.pages}</span> sayfa •{" "}
                    {job.mebKazanimYili} •{" "}
                    <span className="font-mono">{job.projeKodu}</span>
                  </div>

                  <div className="flex gap-2 pt-1">
                    <Link href={`/panel/yazi/project/${id}/job/${job.id}`} className="flex-1">
                      <Button size="sm" className="w-full">
                        Çalışma Alanı
                      </Button>
                    </Link>
                    <Link href={`/panel/yazi/project/${id}/new-job?copyFrom=${job.id}`}>
                      <Button size="sm" variant="outline" title="Aynı Setup ile Yeni İş">
                        Kopyala
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
