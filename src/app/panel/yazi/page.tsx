import { prisma } from "@/lib/db";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import ProjectList from "@/components/projects/ProjectList";
import AppHeader from "@/components/layout/AppHeader";

export const dynamic = "force-dynamic";

export default async function YaziHomePage() {
  const session = await getServerSession(authOptions);
  const isAdmin = (session?.user as any)?.role === "ADMIN";
  const userId = session?.user?.id;

  const projects = await prisma.project.findMany({
    where: isAdmin ? {} : { userId: userId! },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true } },
      _count: { select: { jobs: true } },
    },
  });

  return (
    <main className="min-h-screen bg-background">
      <AppHeader />
      <div className="container mx-auto px-6 py-8">
        <ProjectList projects={projects} isAdmin={isAdmin} />
      </div>
    </main>
  );
}
