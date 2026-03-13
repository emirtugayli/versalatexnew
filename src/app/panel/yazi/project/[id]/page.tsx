import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Button } from "@/components/ui/button";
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

  const session = await getServerSession(authOptions);
  const isAdmin = (session?.user as any)?.role === "ADMIN";
  const userId = session?.user?.id;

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
  if (!isAdmin && project.userId !== userId) redirect("/panel/yazi");

  return (
    <main className="min-h-screen bg-white">
      <AppHeader
        actions={
          <Link href={`/panel/yazi/project/${id}/new-job`}>
            <Button className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl shadow-sm">
              + Yeni İş
            </Button>
          </Link>
        }
      >
        <div>
          <h1 className="text-xl font-bold text-gray-900">{project.name}</h1>
          <p className="text-xs text-gray-500">
            {new Date(project.createdAt).toLocaleDateString("tr-TR")}
          </p>
        </div>
      </AppHeader>

      <div className="container mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-6">
          <h2 className="text-lg font-semibold text-gray-900">İşler</h2>
          <Badge variant="secondary" className="text-xs font-medium">
            {project.jobs.length}
          </Badge>
        </div>

        {project.jobs.length === 0 ? (
          <div className="text-center py-20">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-100 mb-4">
              <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
              </svg>
            </div>
            <p className="text-lg font-medium text-gray-900 mb-1">Henüz iş yok</p>
            <p className="text-sm text-gray-500 mb-6">İlk işi oluşturmak için SETUP formunu doldurun.</p>
            <Link href={`/panel/yazi/project/${id}/new-job`}>
              <Button className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl shadow-sm">
                İlk İşi Oluştur
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {project.jobs.map((job) => (
              <div
                key={job.id}
                className="group h-full rounded-2xl border border-gray-200 bg-white p-6 flex flex-col gap-3 shadow-sm hover:shadow-xl hover:border-gray-300 transition-all duration-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-gray-900">
                    {job.mebKaynak}
                  </h3>
                  <Badge
                    variant={job.status === "ACTIVE" ? "default" : "secondary"}
                    className="shrink-0 text-xs"
                  >
                    {job.status === "ACTIVE" ? "Aktif" : job.status}
                  </Badge>
                </div>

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

                <div className="text-xs text-gray-500 mt-auto">
                  <span className="font-medium text-gray-700">{job._count.pages}</span> sayfa •{" "}
                  {job.mebKazanimYili} •{" "}
                  <span className="font-mono">{job.projeKodu}</span>
                </div>

                <div className="flex gap-2 pt-1">
                  <Link href={`/panel/yazi/project/${id}/job/${job.id}`} className="flex-1">
                    <Button size="sm" className="w-full bg-gray-900 text-white hover:bg-gray-800 rounded-xl shadow-sm">
                      Çalışma Alanı
                    </Button>
                  </Link>
                  <Link href={`/panel/yazi/project/${id}/new-job?copyFrom=${job.id}`}>
                    <Button size="sm" variant="outline" title="Aynı Setup ile Yeni İş" className="rounded-xl">
                      Kopyala
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
