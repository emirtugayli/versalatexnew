import AppHeader from "@/components/layout/AppHeader";
import EditorProjectList from "@/components/editor/EditorProjectList";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditorPage() {
  const projects = await prisma.editorProject.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { sessions: true } },
    },
  });

  return (
    <main className="min-h-screen bg-white">
      <AppHeader />
      <div className="container mx-auto px-6 py-8">
        <EditorProjectList projects={projects} />
      </div>
    </main>
  );
}
