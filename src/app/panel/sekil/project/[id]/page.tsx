import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import AppHeader from "@/components/layout/AppHeader";

export const dynamic = "force-dynamic";

const LEVEL_LABELS: Record<string, string> = {
  ANAOKULU: "Anaokulu",
  ILKOKUL: "İlkokul",
  ORTAOKUL: "Ortaokul",
  LISE: "Lise",
};

const COMPOSITION_LABELS: Record<string, string> = {
  TEXT: "Metin",
  IMAGE: "Görsel",
  HANDWRITING: "El Yazısı",
};

const STYLE_SOURCE_LABELS: Record<string, string> = {
  SYSTEM_MENU: "Sistem Stili",
  USER_IMAGE: "Kullanıcı Görseli",
  USER_PROMPT: "Özel Prompt",
};

export default async function SekilProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await getServerSession(authOptions);
  const isAdmin = (session?.user as any)?.role === "ADMIN";
  const userId = session?.user?.id;

  const project = await prisma.sekilProject.findUnique({
    where: { id },
    include: {
      sessions: {
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { buffers: true, images: true } },
        },
      },
    },
  });

  if (!project) notFound();
  if (!isAdmin && project.userId !== userId) redirect("/panel/sekil");

  return (
    <main className="min-h-screen bg-white">
      <AppHeader
        actions={
          <Link href={`/panel/sekil/project/${id}/new-session`}>
            <Button className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl shadow-sm">
              + Yeni Oturum
            </Button>
          </Link>
        }
      >
        <Link
          href="/panel/sekil"
          className="text-muted-foreground hover:text-foreground text-sm"
        >
          ← Projeler
        </Link>
        <Separator orientation="vertical" className="h-4" />
        <div>
          <h1 className="text-xl font-bold text-gray-900">{project.name}</h1>
          <p className="text-xs text-gray-500">
            {new Date(project.createdAt).toLocaleDateString("tr-TR")}
          </p>
        </div>
      </AppHeader>

      <div className="container mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-6">
          <h2 className="text-lg font-semibold text-gray-900">Oturumlar</h2>
          <Badge variant="secondary" className="text-xs font-medium">
            {project.sessions.length}
          </Badge>
        </div>

        {project.sessions.length === 0 ? (
          <div className="text-center py-20">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gray-100 mb-4">
              <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.41a2.25 2.25 0 013.182 0l2.909 2.91m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              </svg>
            </div>
            <p className="text-lg font-medium text-gray-900 mb-1">Henüz oturum yok</p>
            <p className="text-sm text-gray-500 mb-6">
              İlk şekil oturumunu oluşturmak için ayarları yapılandırın.
            </p>
            <Link href={`/panel/sekil/project/${id}/new-session`}>
              <Button className="bg-gray-900 text-white hover:bg-gray-800 rounded-xl shadow-sm">
                İlk Oturumu Oluştur
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {project.sessions.map((session) => (
              <div
                key={session.id}
                className="group h-full rounded-2xl border border-gray-200 bg-white p-6 flex flex-col gap-3 shadow-sm hover:shadow-xl hover:border-gray-300 transition-all duration-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-gray-900">
                    Oturum #{session.id.slice(-6)}
                  </h3>
                  <Badge
                    variant={session.status === "ACTIVE" ? "default" : "secondary"}
                    className="shrink-0 text-xs"
                  >
                    {session.status === "ACTIVE" ? "Aktif" : session.status}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className="text-xs">
                    {LEVEL_LABELS[session.level] ?? session.level}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {session.subjectLabel}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    {COMPOSITION_LABELS[session.compositionInput] ?? session.compositionInput}
                  </Badge>
                  {session.styleSource && (
                    <Badge variant="outline" className="text-xs">
                      {STYLE_SOURCE_LABELS[session.styleSource] ?? session.styleSource}
                    </Badge>
                  )}
                </div>

                <div className="text-xs text-gray-500 mt-auto">
                  <span className="font-medium text-gray-700">{session._count.images}</span> görsel •{" "}
                  {new Date(session.createdAt).toLocaleDateString("tr-TR")}
                </div>

                <div className="flex gap-2 pt-1">
                  <Link href={`/panel/sekil/studio/${session.id}`} className="flex-1">
                    <Button size="sm" className="w-full bg-gray-900 text-white hover:bg-gray-800 rounded-xl shadow-sm">
                      Stüdyo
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
