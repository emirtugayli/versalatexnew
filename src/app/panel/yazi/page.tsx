import { prisma } from "@/lib/db";
import ProjectList from "@/components/projects/ProjectList";
import AppHeader from "@/components/layout/AppHeader";

export const dynamic = "force-dynamic";

export default async function YaziHomePage() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { jobs: true } },
    },
  });

  return (
    <main className="min-h-screen bg-background">
      <AppHeader />
      <div className="container mx-auto px-6 py-8">
        <ProjectList projects={projects} />
      </div>
    </main>
  );
}
