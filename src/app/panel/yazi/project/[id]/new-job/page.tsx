import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import SetupForm from "@/components/projects/SetupForm";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import AppHeader from "@/components/layout/AppHeader";

export const dynamic = "force-dynamic";

export default async function NewJobPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ copyFrom?: string }>;
}) {
  const { id } = await params;
  const { copyFrom } = await searchParams;

  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) notFound();

  // copyFrom: aynı SETUP ile yeni iş özelliği
  let copyFromJob = null;
  if (copyFrom) {
    copyFromJob = await prisma.job.findUnique({
      where: { id: copyFrom },
    });
  }

  return (
    <main className="min-h-screen bg-gray-50/50">
      <AppHeader>
        <Link
          href={`/panel/yazi/project/${id}`}
          className="text-muted-foreground hover:text-foreground text-sm"
        >
          ← {project.name}
        </Link>
        <Separator orientation="vertical" className="h-4" />
        <h1 className="text-xl font-bold text-gray-900">
          {copyFromJob ? "Aynı Setup ile Yeni İş" : "Yeni İş — SETUP"}
        </h1>
      </AppHeader>
      <div className="container mx-auto px-6 py-8 max-w-2xl">
        {copyFromJob && (
          <div className="mb-5 p-4 bg-gray-100 rounded-2xl border border-gray-200 text-sm text-gray-700">
            <strong>{copyFromJob.mebKaynak}</strong> kaynağından SETUP değerleri kopyalandı.
          </div>
        )}
        <div className="rounded-2xl border border-gray-200 bg-white shadow-sm p-8">
          <SetupForm projectId={id} copyFromJob={copyFromJob} />
        </div>
      </div>
    </main>
  );
}
