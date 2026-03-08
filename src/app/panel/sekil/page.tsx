import AppHeader from "@/components/layout/AppHeader";
import SekilProjectList from "@/components/sekil/SekilProjectList";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SekilPage() {
  const projects = await prisma.sekilProject.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { sessions: true } },
    },
  });

  return (
    <main className="min-h-screen bg-white">
      <AppHeader />
      <div className="container mx-auto px-6 py-8">
        <SekilProjectList projects={projects} />
      </div>
    </main>
  );
}
