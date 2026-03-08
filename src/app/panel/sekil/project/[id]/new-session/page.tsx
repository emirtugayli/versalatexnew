import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import SekilSetupForm from "@/components/sekil/SekilSetupForm";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import AppHeader from "@/components/layout/AppHeader";

export const dynamic = "force-dynamic";

export default async function NewSekilSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const project = await prisma.sekilProject.findUnique({ where: { id } });
  if (!project) notFound();

  return (
    <main className="min-h-screen bg-gray-50/50">
      <AppHeader>
        <Link
          href={`/panel/sekil/project/${id}`}
          className="text-muted-foreground hover:text-foreground text-sm"
        >
          ← {project.name}
        </Link>
        <Separator orientation="vertical" className="h-4" />
        <h1 className="text-xl font-bold text-gray-900">
          Yeni Şekil Oturumu
        </h1>
      </AppHeader>
      <div className="container mx-auto px-6 py-8 max-w-2xl">
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-8">
          <SekilSetupForm projectId={id} />
        </div>
      </div>
    </main>
  );
}
